/** One player or team on a leaderboard. */
export interface ScoreEntry {
  id: string;
  score: number;
}

export interface RankedEntry extends ScoreEntry {
  /** 1 for the top score. Ties share a rank and the next rank skips (1, 1, 3). */
  rank: number;
}

/**
 * Highest score first, with tied scores sharing a rank ("standard
 * competition" ranking, as on a sports table). Equal scores keep their input
 * order, so a game decides who is listed first in a tie.
 */
export function rankScores(entries: readonly ScoreEntry[]): RankedEntry[] {
  const sorted = entries.map((e, i) => ({ e, i })).sort((a, b) => b.e.score - a.e.score || a.i - b.i);
  const ranked: RankedEntry[] = [];
  sorted.forEach(({ e }, i) => {
    const prev = ranked[i - 1];
    ranked.push({ ...e, rank: prev && prev.score === e.score ? prev.rank : i + 1 });
  });
  return ranked;
}

/** The ids sharing first place: one winner, several on a tie, none when empty. */
export function leaders(entries: readonly ScoreEntry[]): string[] {
  return rankScores(entries)
    .filter((e) => e.rank === 1)
    .map((e) => e.id);
}

/** "1st", "2nd", "3rd", "4th"… for standings read out loud. */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
}
