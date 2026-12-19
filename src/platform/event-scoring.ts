import type { Placing } from "./game-plugin.ts";
import { rankScores, type RankedEntry, type ScoreEntry } from "./leaderboard.ts";

// Event Mode's running leaderboard: every finished game hands out points by
// finishing place, so a guest who plays all night beats one who won once.
// Places, not raw scores, because each game counts points on its own scale
// (a quiz scores in the thousands, Survey Says in the hundreds).

/** Event points for 1st, 2nd and 3rd. Everyone below third gets none. */
export const PLACE_POINTS: readonly number[] = [3, 2, 1];

/** The event points one finishing place is worth. */
export function placePoints(place: number): number {
  return PLACE_POINTS[place - 1] ?? 0;
}

/**
 * A ranking grouped into places: tied entries share one place, and each
 * entry's ids come from `idsFor` (a team's members, or the entry itself).
 */
export function placingsFromRanking(ranked: readonly RankedEntry[], idsFor: (id: string) => string[] = (id) => [id]): Placing[] {
  const byPlace = new Map<number, string[]>();
  for (const r of ranked) byPlace.set(r.rank, [...(byPlace.get(r.rank) ?? []), ...idsFor(r.id)]);
  return [...byPlace].map(([place, ids]) => ({ place, ids }));
}

/** Shorthand: rank scores, then group them into places. */
export function placingsFromScores(entries: readonly ScoreEntry[], idsFor?: (id: string) => string[]): Placing[] {
  return placingsFromRanking(rankScores(entries), idsFor);
}

/** One finished game at the event: its places, and which guests each place ID stands for. */
export interface ScoredGame {
  placings: readonly Placing[];
  guestsFor(id: string): readonly string[];
}

/**
 * Event points per guest over every finished game. A guest counts once per
 * game at their best place, even if they somehow held two places in it.
 */
export function eventPoints(games: readonly ScoredGame[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const game of games) {
    const best = new Map<string, number>();
    for (const { place, ids } of game.placings) {
      const points = placePoints(place);
      for (const id of ids) {
        for (const guest of game.guestsFor(id)) best.set(guest, Math.max(best.get(guest) ?? 0, points));
      }
    }
    for (const [guest, points] of best) totals.set(guest, (totals.get(guest) ?? 0) + points);
  }
  return totals;
}
