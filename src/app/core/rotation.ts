/**
 * Rotazione delle storie: al round r (1-based) il giocatore in posizione i del
 * cerchio prosegue la storia iniziata dal giocatore in posizione (i + r − 1) mod N.
 * Garantisce: al round 1 ognuno inizia la propria storia; mai la storia del round
 * precedente; nessuna ripetizione finché il round è ≤ N.
 */
export function storyIndexFor(position: number, round: number, playerCount: number): number {
  return (position + round - 1) % playerCount;
}

export function computeAssignments(
  circle: readonly string[],
  round: number,
): Record<string, number> {
  const assignments: Record<string, number> = {};
  circle.forEach((playerId, position) => {
    assignments[playerId] = storyIndexFor(position, round, circle.length);
  });
  return assignments;
}

export function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
