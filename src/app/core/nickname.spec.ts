import { describe, expect, it } from 'vitest';

import { NICKNAME_MAX_LENGTH } from './models';
import { dedupNickname, randomNickname, sanitizeNickname } from './nickname';

describe('randomNickname', () => {
  it('genera nickname non vuoti entro la lunghezza massima, in entrambe le lingue', () => {
    for (const lang of ['it', 'en'] as const) {
      for (let i = 0; i < 200; i++) {
        const nickname = randomNickname(lang);
        expect(nickname.length).toBeGreaterThan(0);
        expect(nickname.length).toBeLessThanOrEqual(NICKNAME_MAX_LENGTH);
      }
    }
  });
});

describe('sanitizeNickname', () => {
  it('rimuove spazi superflui e tronca alla lunghezza massima', () => {
    expect(sanitizeNickname('  Marco   Rossi  ')).toBe('Marco Rossi');
    expect(sanitizeNickname('x'.repeat(50))).toHaveLength(NICKNAME_MAX_LENGTH);
    expect(sanitizeNickname('   ')).toBe('');
  });
});

describe('dedupNickname', () => {
  it('lascia intatto un nickname libero', () => {
    expect(dedupNickname('Marco', ['Anna'])).toBe('Marco');
  });

  it('aggiunge un suffisso numerico progressivo ai duplicati', () => {
    expect(dedupNickname('Marco', ['Marco'])).toBe('Marco (2)');
    expect(dedupNickname('Marco', ['Marco', 'Marco (2)'])).toBe('Marco (3)');
  });

  it('tronca la base per restare entro la lunghezza massima anche col suffisso', () => {
    const base = 'A'.repeat(NICKNAME_MAX_LENGTH);
    const deduped = dedupNickname(base, [base]);
    expect(deduped.endsWith(' (2)')).toBe(true);
    expect(deduped.length).toBeLessThanOrEqual(NICKNAME_MAX_LENGTH);
  });
});
