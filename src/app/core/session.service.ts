import { Injectable, effect, inject, signal } from '@angular/core';

import { GameStore } from './game-store';
import { HostEngine } from './host-engine';
import { JOIN_TIMEOUT_MS } from './models';
import type { GameParams, JoinError } from './models';
import { P2pService } from './p2p.service';
import { generateRoomId } from './room-id';
import { WakeLockService } from './wake-lock.service';

/**
 * Orchestratore della sessione: crea/aggancia la stanza P2P, ospita il
 * motore di gioco quando si è host e fa da facciata per le schermate.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly p2p = inject(P2pService);
  private readonly store = inject(GameStore);
  private readonly wakeLock = inject(WakeLockService);

  private engine: HostEngine | null = null;
  private lastRound = -1;
  /** Annulla un tentativo di join pendente senza toccare la sessione successiva. */
  private cancelPendingJoin: (() => void) | null = null;

  /** True dal click di invio finché l'host non conferma (evita doppi invii). */
  private readonly _submitPending = signal(false);
  readonly submitPending = this._submitPending.asReadonly();

  constructor() {
    effect(() => {
      const phase = this.store.phase();
      const active =
        this.store.status() === 'connected' && (phase === 'writing' || phase === 'reading');
      if (active) {
        void this.wakeLock.acquire();
      } else {
        void this.wakeLock.release();
      }
    });
    effect(() => {
      const round = this.store.room()?.round ?? -1;
      if (round !== this.lastRound) {
        this.lastRound = round;
        this._submitPending.set(false);
      }
      if (this.store.hasSubmitted()) {
        this._submitPending.set(false);
      }
    });
  }

  get inviteLink(): string {
    return `${location.origin}${location.pathname}#/join/${this.store.roomId()}`;
  }

  hostGame(nickname: string): void {
    this.leave();
    const roomId = generateRoomId();
    this.store.startConnecting(roomId, this.p2p.selfId);
    const engine = new HostEngine(this.p2p.selfId, nickname, (state, guests) => {
      this.p2p.sendState(state, guests);
      this.store.applyRoom(state);
    });
    this.engine = engine;
    this.p2p.connect(roomId, {
      onPeerJoin: peerId => this.p2p.announce({ hostId: this.p2p.selfId }, peerId),
      onPeerLeave: peerId => engine.peerLeft(peerId),
      onJoinRequest: (msg, peerId) =>
        this.p2p.respondJoin(peerId, engine.tryJoin(peerId, msg?.nickname ?? '')),
      onSubmit: (msg, peerId) => engine.handleSubmit(peerId, msg),
    });
    engine.start();
  }

  /**
   * Handshake di join: si entra nella room e si attende l'annuncio dell'host;
   * senza risposta entro il timeout la partita è considerata inesistente.
   * Si risolve alla ricezione del primo stato (l'host ci ha ammessi).
   */
  joinGame(roomId: string, nickname: string): Promise<void> {
    this.leave();
    this.store.startConnecting(roomId, this.p2p.selfId);
    return new Promise<void>((resolve, reject) => {
      let hostId: string | null = null;
      let settled = false;
      const fail = (reason: JoinError): void => {
        if (settled) {
          return;
        }
        settled = true;
        this.cancelPendingJoin = null;
        clearTimeout(timer);
        this.p2p.disconnect();
        this.store.reset();
        reject(reason);
      };
      const timer = setTimeout(() => fail('not-found'), JOIN_TIMEOUT_MS);
      // leave() salda il tentativo pendente senza disconnect/reset:
      // quelli riguardano la sessione corrente, non quella successiva.
      this.cancelPendingJoin = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject('connect');
        }
      };
      try {
        this.p2p.connect(roomId, {
          onJoinError: () => fail('connect'),
          onAnnounce: (msg, peerId) => {
            // Solo annunci auto-dichiarati: l'identità dell'host è il mittente.
            if (hostId != null || msg?.hostId !== peerId) {
              return;
            }
            hostId = peerId;
            this.p2p.requestJoin(hostId, { nickname });
          },
          onJoinResponse: (res, peerId) => {
            if (peerId !== hostId || res?.ok !== false) {
              return;
            }
            fail(res.reason);
          },
          onState: (state, peerId) => {
            // Lo stato è accettato solo dall'host identificato dall'annuncio.
            if (hostId == null || peerId !== hostId || state?.hostId !== hostId) {
              return;
            }
            this.store.applyRoom(state);
            if (!settled) {
              settled = true;
              this.cancelPendingJoin = null;
              clearTimeout(timer);
              resolve();
            }
          },
          onPeerLeave: peerId => {
            if (peerId !== hostId) {
              return;
            }
            if (settled) {
              this.handleHostLoss();
            } else {
              fail('connect');
            }
          },
        });
      } catch {
        fail('connect');
      }
    });
  }

  submitParagraph(text: string): void {
    const room = this.store.room();
    if (!room || room.phase !== 'writing' || this.store.hasSubmitted() || this.submitPending()) {
      return;
    }
    this._submitPending.set(true);
    if (this.engine) {
      this.engine.handleSubmit(this.p2p.selfId, { round: room.round, text });
    } else {
      this.p2p.sendSubmit(room.hostId, { round: room.round, text });
    }
  }

  updateParams(patch: Partial<GameParams>): void {
    this.engine?.updateParams(patch);
  }

  startGame(): void {
    this.engine?.startGame();
  }

  readingNext(): void {
    this.engine?.readingNext();
  }

  backToLobby(): void {
    this.engine?.backToLobby();
  }

  leave(): void {
    this.cancelPendingJoin?.();
    this.cancelPendingJoin = null;
    this.engine?.destroy();
    this.engine = null;
    this.p2p.disconnect();
    this.store.reset();
  }

  private handleHostLoss(): void {
    const phase = this.store.phase();
    this.p2p.disconnect();
    if (phase === 'reading' || phase === 'recap') {
      // Le storie complete sono già arrivate: si prosegue in locale.
      this.store.switchToLocalRecap();
    } else {
      // Chiave di traduzione: il messaggio è tradotto al momento della visualizzazione.
      this.store.endSession('game.connectionLost');
    }
  }
}
