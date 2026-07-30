/**
 * Il roomId è l'unico segreto d'accesso alla stanza: generato con entropia
 * crittografica, 11 caratteri da un alfabeto di 64 simboli URL-safe = 66 bit.
 */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export const ROOM_ID_LENGTH = 11;

export function generateRoomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ROOM_ID_LENGTH));
  return Array.from(bytes, byte => ALPHABET[byte & 63]).join('');
}

export function isValidRoomId(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{11}$/.test(value);
}
