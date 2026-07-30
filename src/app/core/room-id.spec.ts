import { describe, expect, it } from 'vitest';

import { generateRoomId, isValidRoomId } from './room-id';

describe('generateRoomId', () => {
  it('genera id validi e distinti', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const id = generateRoomId();
      expect(isValidRoomId(id)).toBe(true);
      ids.add(id);
    }
    expect(ids.size).toBe(100);
  });
});

describe('isValidRoomId', () => {
  it('accetta solo il formato atteso', () => {
    expect(isValidRoomId(null)).toBe(false);
    expect(isValidRoomId(undefined)).toBe(false);
    expect(isValidRoomId('')).toBe(false);
    expect(isValidRoomId('abc')).toBe(false);
    expect(isValidRoomId('a'.repeat(12))).toBe(false);
    expect(isValidRoomId('abcDEF123-_x'.slice(0, 11))).toBe(true);
    expect(isValidRoomId('abc DEF123!')).toBe(false);
  });
});
