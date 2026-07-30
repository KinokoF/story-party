import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

import type { RoomState } from './models';

export type SessionStatus = 'idle' | 'connecting' | 'connected' | 'ended';

interface GameSlice {
  status: SessionStatus;
  myId: string | null;
  roomId: string | null;
  room: RoomState | null;
  /** Scadenza del turno sull'orologio locale, derivata da remainingMs (indicativa). */
  localDeadline: number | null;
  endMessage: string | null;
}

const initialSlice: GameSlice = {
  status: 'idle',
  myId: null,
  roomId: null,
  room: null,
  localDeadline: null,
  endMessage: null,
};

export const GameStore = signalStore(
  { providedIn: 'root' },
  withState(initialSlice),
  withComputed(({ room, myId }) => ({
    phase: computed(() => room()?.phase ?? null),
    params: computed(() => room()?.params ?? null),
    players: computed(() => room()?.players ?? []),
    isHost: computed(() => {
      const r = room();
      return r != null && r.hostId === myId();
    }),
    hasSubmitted: computed(() => {
      const r = room();
      const id = myId();
      return r != null && id != null && r.submitted.includes(id);
    }),
    /** La storia assegnata a me nel round corrente. */
    myStory: computed(() => {
      const r = room();
      const id = myId();
      if (!r || id == null) {
        return null;
      }
      const index = r.assignments[id];
      return index == null ? null : (r.stories[index] ?? null);
    }),
    /** La storia attualmente in lettura. */
    readingStory: computed(() => {
      const r = room();
      if (!r?.reading) {
        return null;
      }
      return r.stories[r.reading.order[r.reading.pos]] ?? null;
    }),
    /** Storie nell'ordine di lettura (ordine di ingresso in lobby degli iniziatori). */
    orderedStories: computed(() => {
      const r = room();
      if (!r || r.circle.length === 0) {
        return [];
      }
      return r.players.map(p => r.stories[r.circle.indexOf(p.id)]).filter(story => story != null);
    }),
  })),
  withMethods(store => ({
    startConnecting(roomId: string, myId: string): void {
      patchState(store, { ...initialSlice, status: 'connecting', roomId, myId });
    },
    applyRoom(room: RoomState): void {
      // Difesa in profondità: uno stato arrivato in ritardo, dopo la fine
      // o il reset della sessione, non deve resuscitarla.
      const status = store.status();
      if (status !== 'connecting' && status !== 'connected') {
        return;
      }
      patchState(store, {
        status: 'connected',
        room,
        localDeadline: room.remainingMs == null ? null : Date.now() + room.remainingMs,
      });
    },
    endSession(message: string): void {
      patchState(store, { status: 'ended', endMessage: message, localDeadline: null });
    },
    /** Caduto l'host a storie già ricevute: si prosegue in locale dal riepilogo. */
    switchToLocalRecap(): void {
      const room = store.room();
      if (room) {
        patchState(store, { room: { ...room, phase: 'recap', reading: null }, localDeadline: null });
      }
    },
    reset(): void {
      patchState(store, initialSlice);
    },
  })),
);
