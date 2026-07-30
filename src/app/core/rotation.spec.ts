import { describe, expect, it } from 'vitest';

import { computeAssignments, storyIndexFor } from './rotation';

describe('storyIndexFor', () => {
  it('al round 1 ognuno inizia la propria storia', () => {
    for (let n = 2; n <= 16; n++) {
      for (let position = 0; position < n; position++) {
        expect(storyIndexFor(position, 1, n)).toBe(position);
      }
    }
  });

  it('mai la storia del round precedente e mai ripetuta finché round ≤ N', () => {
    for (let n = 2; n <= 8; n++) {
      for (let position = 0; position < n; position++) {
        const seen: number[] = [];
        let previous: number | null = null;
        for (let round = 1; round <= n; round++) {
          const index = storyIndexFor(position, round, n);
          expect(index).toBeGreaterThanOrEqual(0);
          expect(index).toBeLessThan(n);
          if (previous != null) {
            expect(index).not.toBe(previous);
          }
          seen.push(index);
          previous = index;
        }
        expect(new Set(seen).size).toBe(n);
      }
    }
  });

  it('con R > N il vincolo del round precedente resta soddisfatto (incluso N=2)', () => {
    for (const n of [2, 3, 5]) {
      for (let position = 0; position < n; position++) {
        let previous: number | null = null;
        for (let round = 1; round <= n * 3; round++) {
          const index = storyIndexFor(position, round, n);
          if (previous != null) {
            expect(index).not.toBe(previous);
          }
          previous = index;
        }
      }
    }
  });
});

describe('computeAssignments', () => {
  it('ogni round è una biiezione giocatori → storie', () => {
    const circle = ['a', 'b', 'c', 'd', 'e'];
    for (let round = 1; round <= 12; round++) {
      const assignments = computeAssignments(circle, round);
      const values = Object.values(assignments);
      expect(values).toHaveLength(circle.length);
      expect(new Set(values).size).toBe(circle.length);
    }
  });
});
