import { Injectable } from '@angular/core';
import { joinRoom, selfId } from 'trystero';
import type { DataPayload, MessageAction, Room } from 'trystero';

import type { Announce, JoinRequest, JoinResponse, RoomState, SubmitMessage } from './models';

export interface P2pHandlers {
  onPeerJoin?: (peerId: string) => void;
  onPeerLeave?: (peerId: string) => void;
  /** Errore nel raggiungere i relay di signaling o nel join della stanza. */
  onJoinError?: (error: string) => void;
  onAnnounce?: (msg: Announce, peerId: string) => void;
  onJoinRequest?: (msg: JoinRequest, peerId: string) => void;
  onJoinResponse?: (msg: JoinResponse, peerId: string) => void;
  onState?: (state: RoomState, peerId: string) => void;
  onSubmit?: (msg: SubmitMessage, peerId: string) => void;
}

const APP_ID = 'storyparty-v1';

// Solo STUN pubblici, nessun TURN: si accetta che una minoranza di reti
// (NAT simmetrico, CGNAT, blocco UDP) non possa giocare.
const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }],
};

interface Actions {
  announce: MessageAction;
  joinReq: MessageAction;
  joinRes: MessageAction;
  state: MessageAction;
  submit: MessageAction;
}

/**
 * Involucro di Trystero (strategia Nostr, relay pubblici): stanza, azioni
 * tipizzate ed eventi peer. La stella host-autoritativa è realizzata sopra
 * questa mesh: le azioni sono sempre mirate (target), mai broadcast.
 */
@Injectable({ providedIn: 'root' })
export class P2pService {
  readonly selfId = selfId;

  private room: Room | null = null;
  private actions: Actions | null = null;
  /** Il teardown di Trystero è asincrono: gli eventi in volo di una room
   * abbandonata non devono più raggiungere i handler della sessione. */
  private generation = 0;

  connect(roomId: string, handlers: P2pHandlers): void {
    this.disconnect();
    const generation = ++this.generation;
    const live = (): boolean => generation === this.generation;
    const room = joinRoom({ appId: APP_ID, rtcConfig: RTC_CONFIG }, roomId, {
      onJoinError: details => {
        if (live()) {
          handlers.onJoinError?.(details.error);
        }
      },
    });
    this.room = room;
    this.actions = {
      announce: room.makeAction('announce', {
        onMessage: (data, ctx) => {
          if (live()) {
            handlers.onAnnounce?.(data as unknown as Announce, ctx.peerId);
          }
        },
      }),
      joinReq: room.makeAction('joinReq', {
        onMessage: (data, ctx) => {
          if (live()) {
            handlers.onJoinRequest?.(data as unknown as JoinRequest, ctx.peerId);
          }
        },
      }),
      joinRes: room.makeAction('joinRes', {
        onMessage: (data, ctx) => {
          if (live()) {
            handlers.onJoinResponse?.(data as unknown as JoinResponse, ctx.peerId);
          }
        },
      }),
      state: room.makeAction('state', {
        onMessage: (data, ctx) => {
          if (live()) {
            handlers.onState?.(data as unknown as RoomState, ctx.peerId);
          }
        },
      }),
      submit: room.makeAction('submit', {
        onMessage: (data, ctx) => {
          if (live()) {
            handlers.onSubmit?.(data as unknown as SubmitMessage, ctx.peerId);
          }
        },
      }),
    };
    room.onPeerJoin = peerId => {
      if (live()) {
        handlers.onPeerJoin?.(peerId);
      }
    };
    room.onPeerLeave = peerId => {
      if (live()) {
        handlers.onPeerLeave?.(peerId);
      }
    };
  }

  announce(msg: Announce, to: string): void {
    void this.actions?.announce.send(msg as unknown as DataPayload, { target: to });
  }

  requestJoin(hostId: string, msg: JoinRequest): void {
    void this.actions?.joinReq.send(msg as unknown as DataPayload, { target: hostId });
  }

  respondJoin(peerId: string, res: JoinResponse): void {
    void this.actions?.joinRes.send(res as unknown as DataPayload, { target: peerId });
  }

  sendState(state: RoomState, targets: readonly string[]): void {
    if (targets.length > 0) {
      void this.actions?.state.send(state as unknown as DataPayload, { target: [...targets] });
    }
  }

  sendSubmit(hostId: string, msg: SubmitMessage): void {
    void this.actions?.submit.send(msg as unknown as DataPayload, { target: hostId });
  }

  disconnect(): void {
    this.generation++;
    void this.room?.leave();
    this.room = null;
    this.actions = null;
  }
}
