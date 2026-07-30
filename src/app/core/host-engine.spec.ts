import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HostEngine } from './host-engine';
import { GRACE_MS, MAX_PLAYERS } from './models';
import type { RoomState } from './models';

const HOST = 'host-id';

function createEngine(): {
  engine: HostEngine;
  emitted: { state: RoomState; targets: string[] }[];
  last: () => RoomState;
} {
  const emitted: { state: RoomState; targets: string[] }[] = [];
  const engine = new HostEngine(HOST, 'Anna', (state, targets) =>
    emitted.push({ state, targets }),
  );
  engine.start();
  return { engine, emitted, last: () => emitted[emitted.length - 1].state };
}

/** Lobby con host + n guest (g1..gn), partita avviata. */
function startedGame(guestCount: number, turnSeconds = 120): ReturnType<typeof createEngine> {
  const ctx = createEngine();
  for (let i = 1; i <= guestCount; i++) {
    expect(ctx.engine.tryJoin(`g${i}`, `Guest${i}`)).toEqual({ ok: true });
  }
  ctx.engine.updateParams({ turnSeconds });
  ctx.engine.startGame();
  return ctx;
}

function submitAll(ctx: ReturnType<typeof createEngine>, text = 'testo'): void {
  const state = ctx.last();
  for (const player of state.players.filter(p => p.connected)) {
    ctx.engine.handleSubmit(player.id, { round: state.round, text });
  }
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('lobby', () => {
  it('ammette i giocatori, deduplica i nickname e aggiorna il default dei round', () => {
    const { engine, last } = createEngine();
    expect(engine.tryJoin('g1', 'Anna')).toEqual({ ok: true });
    expect(engine.tryJoin('g2', 'Anna')).toEqual({ ok: true });
    const state = last();
    expect(state.players.map(p => p.nickname)).toEqual(['Anna', 'Anna (2)', 'Anna (3)']);
    expect(state.params.rounds).toBe(3);
  });

  it('non tocca più il default dei round dopo una modifica manuale', () => {
    const { engine, last } = createEngine();
    engine.updateParams({ rounds: 7 });
    engine.tryJoin('g1', 'Bruno');
    expect(last().params.rounds).toBe(7);
  });

  it('rifiuta il 17° giocatore con motivo «full»', () => {
    const { engine } = createEngine();
    for (let i = 1; i < MAX_PLAYERS; i++) {
      expect(engine.tryJoin(`g${i}`, `Guest${i}`)).toEqual({ ok: true });
    }
    expect(engine.tryJoin('extra', 'Extra')).toEqual({ ok: false, reason: 'full' });
  });

  it('rifiuta i join a partita iniziata con motivo «started»', () => {
    const ctx = startedGame(1);
    expect(ctx.engine.tryJoin('late', 'Ritardatario')).toEqual({ ok: false, reason: 'started' });
  });

  it('rimuove chi lascia la lobby', () => {
    const { engine, last } = createEngine();
    engine.tryJoin('g1', 'Bruno');
    engine.peerLeft('g1');
    expect(last().players).toHaveLength(1);
    expect(last().params.rounds).toBe(1);
  });

  it('tiene coerenti minimo e massimo dei caratteri', () => {
    const { engine, last } = createEngine();
    engine.updateParams({ minChars: 500 });
    expect(last().params.maxChars).toBe(500);
    engine.updateParams({ maxChars: 100 });
    expect(last().params.minChars).toBe(100);
  });
});

describe('avvio della partita', () => {
  it('non parte con meno di 2 giocatori', () => {
    const { engine, last } = createEngine();
    engine.startGame();
    expect(last().phase).toBe('lobby');
  });

  it('al round 1 ognuno inizia la propria storia', () => {
    const ctx = startedGame(2);
    const state = ctx.last();
    expect(state.phase).toBe('writing');
    expect(state.round).toBe(1);
    expect(state.stories).toHaveLength(3);
    for (const player of state.players) {
      const story = state.stories[state.assignments[player.id]];
      expect(story.starterId).toBe(player.id);
    }
  });
});

describe('round di scrittura', () => {
  it('accetta i paragrafi, tronca al massimo e avanza quando tutti hanno inviato', () => {
    const ctx = startedGame(1);
    ctx.engine.updateParams({ maxChars: 10 });
    const round1 = ctx.last();
    expect(round1.params.maxChars).toBe(200); // i parametri sono modificabili solo in lobby
    ctx.engine.handleSubmit(HOST, { round: 1, text: '  testo lungo oltre il massimo  ' });
    expect(ctx.last().submitted).toEqual([HOST]);
    ctx.engine.handleSubmit('g1', { round: 1, text: 'ciao' });
    const round2 = ctx.last();
    expect(round2.round).toBe(2);
    expect(round2.submitted).toEqual([]);
    const hostStory = round2.stories.find(s => s.starterId === HOST);
    expect(hostStory?.paragraphs[0].text).toBe('testo lungo oltre il massimo'.slice(0, 200));
  });

  it('un invio vuoto fa saltare il turno alla storia', () => {
    const ctx = startedGame(1);
    ctx.engine.handleSubmit(HOST, { round: 1, text: '   ' });
    ctx.engine.handleSubmit('g1', { round: 1, text: 'pieno' });
    const state = ctx.last();
    const hostStory = state.stories.find(s => s.starterId === HOST);
    const guestStory = state.stories.find(s => s.starterId === 'g1');
    expect(hostStory?.paragraphs).toHaveLength(0);
    expect(guestStory?.paragraphs).toHaveLength(1);
  });

  it('ignora invii doppi, di round sbagliato o di sconosciuti', () => {
    const ctx = startedGame(1);
    ctx.engine.handleSubmit(HOST, { round: 2, text: 'round sbagliato' });
    ctx.engine.handleSubmit('estraneo', { round: 1, text: 'intruso' });
    ctx.engine.handleSubmit(HOST, { round: 1, text: 'primo' });
    ctx.engine.handleSubmit(HOST, { round: 1, text: 'secondo' });
    const state = ctx.last();
    expect(state.submitted).toEqual([HOST]);
    const total = state.stories.flatMap(s => s.paragraphs);
    expect(total).toHaveLength(1);
    expect(total[0].text).toBe('primo');
  });

  it('alla scadenza del timer più la grazia i mancanti valgono come vuoti', () => {
    const ctx = startedGame(1, 60);
    ctx.engine.handleSubmit(HOST, { round: 1, text: 'in tempo' });
    vi.advanceTimersByTime(60_000 + GRACE_MS);
    const state = ctx.last();
    expect(state.round).toBe(2);
    const guestStory = state.stories.find(s => s.starterId === 'g1');
    expect(guestStory?.paragraphs).toHaveLength(0);
  });

  it('la disconnessione a metà round chiude il round se tutti gli altri hanno inviato', () => {
    const ctx = startedGame(1);
    ctx.engine.handleSubmit(HOST, { round: 1, text: 'pronto' });
    ctx.engine.peerLeft('g1');
    const state = ctx.last();
    expect(state.round).toBe(2);
    expect(state.players.find(p => p.id === 'g1')?.connected).toBe(false);
  });

  it('un disconnesso resta nella rotazione e le sue storie saltano i turni', () => {
    const ctx = startedGame(2);
    ctx.engine.peerLeft('g2');
    for (let round = 1; round <= 3; round++) {
      submitAll(ctx);
    }
    const state = ctx.last();
    expect(state.phase).toBe('reading');
    expect(state.stories).toHaveLength(3);
    // ogni storia ha un paragrafo per round tranne quando era assegnata a g2
    for (const story of state.stories) {
      expect(story.paragraphs.length).toBe(2);
    }
  });
});

describe('lettura e riepilogo', () => {
  it('dopo l’ultimo round si legge nell’ordine di ingresso in lobby', () => {
    const ctx = startedGame(2);
    for (let round = 1; round <= 3; round++) {
      submitAll(ctx);
    }
    const state = ctx.last();
    expect(state.phase).toBe('reading');
    expect(state.reading?.pos).toBe(0);
    expect(state.reading?.revealed).toBe(0);
    const order = state.reading!.order;
    const starters = order.map(i => state.stories[i].starterId);
    expect(starters).toEqual(state.players.map(p => p.id));
  });

  it('rivela paragrafo per paragrafo, poi storia successiva, poi riepilogo', () => {
    const ctx = startedGame(1);
    submitAll(ctx, 'uno');
    submitAll(ctx, 'due');
    expect(ctx.last().phase).toBe('reading');
    ctx.engine.readingNext();
    expect(ctx.last().reading?.revealed).toBe(1);
    ctx.engine.readingNext();
    expect(ctx.last().reading?.revealed).toBe(2);
    ctx.engine.readingNext();
    expect(ctx.last().reading).toEqual({ order: expect.any(Array), pos: 1, revealed: 0 });
    ctx.engine.readingNext();
    ctx.engine.readingNext();
    ctx.engine.readingNext();
    expect(ctx.last().phase).toBe('recap');
    expect(ctx.last().reading).toBeNull();
  });

  it('dal riepilogo si torna in lobby: disconnessi rimossi, inviti riaperti, si rigioca', () => {
    const ctx = startedGame(2); // 3 giocatori, 3 round di default
    ctx.engine.peerLeft('g2');
    for (let round = 1; round <= 3; round++) {
      submitAll(ctx);
    }
    while (ctx.last().phase === 'reading') {
      ctx.engine.readingNext();
    }
    expect(ctx.last().phase).toBe('recap');

    ctx.engine.backToLobby();
    const lobby = ctx.last();
    expect(lobby.phase).toBe('lobby');
    expect(lobby.players.map(p => p.id)).toEqual([HOST, 'g1']);
    expect(lobby.round).toBe(0);
    expect(lobby.stories).toHaveLength(0);
    expect(lobby.circle).toHaveLength(0);
    expect(lobby.reading).toBeNull();
    expect(lobby.params.rounds).toBe(2); // il default segue i giocatori rimasti

    // il link di invito torna a funzionare e si può giocare di nuovo
    expect(ctx.engine.tryJoin('g3', 'Nuovo')).toEqual({ ok: true });
    ctx.engine.startGame();
    const rematch = ctx.last();
    expect(rematch.phase).toBe('writing');
    expect(rematch.round).toBe(1);
    expect(rematch.stories).toHaveLength(3);
  });

  it('il ritorno in lobby non fa nulla fuori dal riepilogo', () => {
    const ctx = startedGame(1);
    ctx.engine.backToLobby();
    expect(ctx.last().phase).toBe('writing');
  });

  it('una storia senza paragrafi si salta con un solo click', () => {
    const ctx = startedGame(1);
    ctx.engine.peerLeft('g1'); // il round resta aperto: manca l'host
    ctx.engine.handleSubmit(HOST, { round: 1, text: 'pieno' }); // chiude il round 1
    ctx.engine.handleSubmit(HOST, { round: 2, text: '' }); // salta il turno → lettura
    const state = ctx.last();
    expect(state.phase).toBe('reading');
    const hostStory = state.stories.find(s => s.starterId === HOST);
    const guestStory = state.stories.find(s => s.starterId === 'g1');
    expect(hostStory?.paragraphs).toHaveLength(1);
    expect(guestStory?.paragraphs).toHaveLength(0);
    // si legge prima la storia dell'host (ordine di lobby), poi quella vuota
    ctx.engine.readingNext(); // rivela l'unico paragrafo
    ctx.engine.readingNext(); // passa alla storia vuota
    expect(ctx.last().reading?.pos).toBe(1);
    expect(ctx.last().reading?.revealed).toBe(0);
    ctx.engine.readingNext(); // un solo click: salta la storia vuota
    expect(ctx.last().phase).toBe('recap');
  });
});
