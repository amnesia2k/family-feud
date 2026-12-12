/** A Fast Money turn's points so far. */
export function fmTotal(turn: { responses: ({ points: number } | null)[] }) {
  return turn.responses.reduce((n, r) => n + (r?.points ?? 0), 0);
}
