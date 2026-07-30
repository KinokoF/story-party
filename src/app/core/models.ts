export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 16;
export const GRACE_MS = 3000;
export const JOIN_TIMEOUT_MS = 10_000;
export const NICKNAME_MAX_LENGTH = 20;

export interface GameParams {
  rounds: number;
  minChars: number;
  maxChars: number;
  /** 'all' = tutti i paragrafi precedenti sono visibili */
  visibleParagraphs: number | 'all';
  turnSeconds: number;
}

export const PARAM_LIMITS = {
  rounds: { min: 1, max: 100 },
  minChars: { min: 0, max: 1000 },
  maxChars: { min: 1, max: 1000 },
  visibleParagraphs: { min: 0, max: 100 },
  turnSeconds: { min: 1, max: 3600 },
} as const;

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function defaultParams(playerCount: number): GameParams {
  return {
    rounds: clampInt(playerCount, PARAM_LIMITS.rounds.min, PARAM_LIMITS.rounds.max),
    minChars: 0,
    maxChars: 200,
    visibleParagraphs: 2,
    turnSeconds: 120,
  };
}

export interface Player {
  id: string;
  nickname: string;
  connected: boolean;
}

export interface Paragraph {
  authorId: string;
  round: number;
  text: string;
}

export interface Story {
  index: number;
  starterId: string;
  title: string;
  paragraphs: Paragraph[];
}

export type Phase = 'lobby' | 'writing' | 'reading' | 'recap';

export interface ReadingState {
  /** Indici delle storie nell'ordine di lettura (ordine di ingresso in lobby degli iniziatori). */
  order: number[];
  pos: number;
  revealed: number;
}

export interface RoomState {
  phase: Phase;
  hostId: string;
  params: GameParams;
  /** Ordine di ingresso in lobby. Durante la partita include anche i disconnessi. */
  players: Player[];
  /** 0 in lobby, poi 1..rounds. */
  round: number;
  /** Millisecondi residui del turno al momento dell'emissione dello stato. */
  remainingMs: number | null;
  /** playerIds in ordine circolare casuale, fissato all'avvio. */
  circle: string[];
  /** Indice della storia = posizione nel cerchio di chi l'ha iniziata. */
  stories: Story[];
  /** playerId -> indice della storia assegnata nel round corrente. */
  assignments: Record<string, number>;
  /** playerIds che hanno inviato nel round corrente. */
  submitted: string[];
  reading: ReadingState | null;
}

export interface Announce {
  hostId: string;
}

export interface JoinRequest {
  nickname: string;
}

export type JoinRejectReason = 'started' | 'full';

export type JoinResponse = { ok: true } | { ok: false; reason: JoinRejectReason };

export interface SubmitMessage {
  round: number;
  text: string;
}

export type JoinError = 'not-found' | 'started' | 'full' | 'connect';
