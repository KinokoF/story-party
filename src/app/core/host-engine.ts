import {
  GRACE_MS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  PARAM_LIMITS,
  clampInt,
  defaultParams,
} from './models';
import type { GameParams, JoinResponse, RoomState, Story, SubmitMessage } from './models';
import { dedupNickname, sanitizeNickname } from './nickname';
import { computeAssignments, shuffled } from './rotation';

export type StateEmitter = (state: RoomState, guestIds: string[]) => void;

/**
 * Logica di gioco autoritativa, eseguita solo dall'host.
 * Ogni mutazione termina con broadcast(): uno snapshot dello stato viene
 * emesso verso i guest ammessi e applicato localmente.
 */
export class HostEngine {
  private readonly state: RoomState;
  private roundsTouched = false;
  private deadlineTs: number | null = null;
  private finalizeHandle: ReturnType<typeof setTimeout> | null = null;
  /** peerIds dei guest ammessi e ancora connessi: i destinatari dello stato. */
  private readonly accepted = new Set<string>();

  constructor(
    hostId: string,
    hostNickname: string,
    private readonly emit: StateEmitter,
  ) {
    this.state = {
      phase: 'lobby',
      hostId,
      params: defaultParams(1),
      players: [{ id: hostId, nickname: sanitizeNickname(hostNickname) || 'Host', connected: true }],
      round: 0,
      remainingMs: null,
      circle: [],
      stories: [],
      assignments: {},
      submitted: [],
      reading: null,
    };
  }

  /** Pubblica lo stato iniziale della lobby. */
  start(): void {
    this.broadcast();
  }

  tryJoin(peerId: string, rawNickname: string): JoinResponse {
    if (this.state.phase !== 'lobby') {
      return { ok: false, reason: 'started' };
    }
    if (this.state.players.some(p => p.id === peerId)) {
      return { ok: true };
    }
    if (this.state.players.length >= MAX_PLAYERS) {
      return { ok: false, reason: 'full' };
    }
    const nickname = dedupNickname(
      sanitizeNickname(String(rawNickname ?? '')) || 'Giocatore',
      this.state.players.map(p => p.nickname),
    );
    this.state.players.push({ id: peerId, nickname, connected: true });
    this.accepted.add(peerId);
    this.syncDefaultRounds();
    this.broadcast();
    return { ok: true };
  }

  peerLeft(peerId: string): void {
    this.accepted.delete(peerId);
    const player = this.state.players.find(p => p.id === peerId);
    if (!player) {
      return;
    }
    if (this.state.phase === 'lobby') {
      this.state.players = this.state.players.filter(p => p.id !== peerId);
      this.syncDefaultRounds();
      this.broadcast();
      return;
    }
    if (!player.connected) {
      return;
    }
    player.connected = false;
    if (this.state.phase === 'writing' && !this.state.submitted.includes(peerId)) {
      // La storia assegnata al disconnesso salta subito il turno:
      // il round può chiudersi ora se tutti gli altri hanno inviato.
      if (this.checkRoundEnd()) {
        return;
      }
    }
    this.broadcast();
  }

  updateParams(patch: Partial<GameParams>): void {
    if (this.state.phase !== 'lobby') {
      return;
    }
    const params = this.state.params;
    if (patch.rounds !== undefined) {
      this.roundsTouched = true;
      params.rounds = clampInt(patch.rounds, PARAM_LIMITS.rounds.min, PARAM_LIMITS.rounds.max);
    }
    if (patch.minChars !== undefined) {
      params.minChars = clampInt(
        patch.minChars,
        PARAM_LIMITS.minChars.min,
        PARAM_LIMITS.minChars.max,
      );
      if (params.maxChars < params.minChars) {
        params.maxChars = params.minChars;
      }
    }
    if (patch.maxChars !== undefined) {
      params.maxChars = clampInt(
        patch.maxChars,
        PARAM_LIMITS.maxChars.min,
        PARAM_LIMITS.maxChars.max,
      );
      if (params.minChars > params.maxChars) {
        params.minChars = params.maxChars;
      }
    }
    if (patch.visibleParagraphs !== undefined) {
      params.visibleParagraphs =
        patch.visibleParagraphs === 'all'
          ? 'all'
          : clampInt(
              patch.visibleParagraphs,
              PARAM_LIMITS.visibleParagraphs.min,
              PARAM_LIMITS.visibleParagraphs.max,
            );
    }
    if (patch.turnSeconds !== undefined) {
      params.turnSeconds = clampInt(
        patch.turnSeconds,
        PARAM_LIMITS.turnSeconds.min,
        PARAM_LIMITS.turnSeconds.max,
      );
    }
    this.broadcast();
  }

  startGame(): void {
    if (this.state.phase !== 'lobby' || this.state.players.length < MIN_PLAYERS) {
      return;
    }
    this.state.circle = shuffled(this.state.players.map(p => p.id));
    // Il titolo della storia («La storia di X») è derivato client-side dallo
    // starterId, così ogni giocatore lo vede nella propria lingua.
    this.state.stories = this.state.circle.map(
      (starterId, index): Story => ({ index, starterId, paragraphs: [] }),
    );
    this.beginRound(1);
  }

  handleSubmit(peerId: string, msg: SubmitMessage): void {
    // L'host scarta i payload malformati, non va in eccezione.
    if (msg == null || typeof msg.round !== 'number') {
      return;
    }
    if (this.state.phase !== 'writing' || msg.round !== this.state.round) {
      return;
    }
    if (this.state.submitted.includes(peerId)) {
      return;
    }
    if (!this.state.players.some(p => p.id === peerId)) {
      return;
    }
    const storyIndex = this.state.assignments[peerId];
    const story = storyIndex == null ? undefined : this.state.stories[storyIndex];
    if (!story) {
      return;
    }
    const text = String(msg.text ?? '')
      .trim()
      .slice(0, this.state.params.maxChars);
    if (text.length > 0) {
      story.paragraphs.push({ authorId: peerId, round: this.state.round, text });
    }
    // Paragrafo vuoto: la storia salta il turno.
    this.state.submitted.push(peerId);
    if (!this.checkRoundEnd()) {
      this.broadcast();
    }
  }

  readingNext(): void {
    const reading = this.state.reading;
    if (this.state.phase !== 'reading' || !reading) {
      return;
    }
    const story = this.state.stories[reading.order[reading.pos]];
    if (story && reading.revealed < story.paragraphs.length) {
      reading.revealed++;
    } else if (reading.pos + 1 < reading.order.length) {
      reading.pos++;
      reading.revealed = 0;
    } else {
      this.state.phase = 'recap';
      this.state.reading = null;
    }
    this.broadcast();
  }

  /**
   * Dal riepilogo si torna in lobby per una nuova partita con gli stessi
   * parametri: i giocatori disconnessi vengono rimossi e il link di invito
   * torna a funzionare (i join sono ammessi solo in fase lobby).
   */
  backToLobby(): void {
    if (this.state.phase !== 'recap') {
      return;
    }
    this.clearTimer();
    this.deadlineTs = null;
    this.state.phase = 'lobby';
    this.state.players = this.state.players.filter(p => p.connected);
    this.state.round = 0;
    this.state.circle = [];
    this.state.stories = [];
    this.state.assignments = {};
    this.state.submitted = [];
    this.state.reading = null;
    this.syncDefaultRounds();
    this.broadcast();
  }

  destroy(): void {
    this.clearTimer();
  }

  private beginRound(round: number): void {
    this.state.phase = 'writing';
    this.state.round = round;
    this.state.assignments = computeAssignments(this.state.circle, round);
    this.state.submitted = [];
    this.clearTimer();
    const turnMs = this.state.params.turnSeconds * 1000;
    this.deadlineTs = Date.now() + turnMs;
    // L'host è l'unica autorità sul tempo: dopo la scadenza attende la
    // finestra di grazia, poi i paragrafi non ricevuti valgono come vuoti.
    this.finalizeHandle = setTimeout(() => this.finalizeRound(), turnMs + GRACE_MS);
    this.broadcast();
  }

  private finalizeRound(): void {
    if (this.state.phase !== 'writing') {
      return;
    }
    this.advance();
  }

  private checkRoundEnd(): boolean {
    const pending = this.state.players.filter(
      p => p.connected && !this.state.submitted.includes(p.id),
    );
    if (pending.length > 0) {
      return false;
    }
    this.advance();
    return true;
  }

  private advance(): void {
    this.clearTimer();
    this.deadlineTs = null;
    if (this.state.round >= this.state.params.rounds) {
      this.startReading();
      return;
    }
    this.beginRound(this.state.round + 1);
  }

  private startReading(): void {
    this.state.phase = 'reading';
    this.state.assignments = {};
    this.state.submitted = [];
    this.state.reading = {
      order: this.state.players.map(p => this.state.circle.indexOf(p.id)),
      pos: 0,
      revealed: 0,
    };
    this.broadcast();
  }

  private syncDefaultRounds(): void {
    if (!this.roundsTouched) {
      this.state.params.rounds = clampInt(
        this.state.players.length,
        PARAM_LIMITS.rounds.min,
        PARAM_LIMITS.rounds.max,
      );
    }
  }

  private clearTimer(): void {
    if (this.finalizeHandle != null) {
      clearTimeout(this.finalizeHandle);
      this.finalizeHandle = null;
    }
  }

  private broadcast(): void {
    const snapshot = structuredClone(this.state);
    snapshot.remainingMs =
      this.deadlineTs == null ? null : Math.max(0, this.deadlineTs - Date.now());
    this.emit(snapshot, [...this.accepted]);
  }
}
