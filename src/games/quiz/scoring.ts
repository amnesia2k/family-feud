// Points for a right answer: faster is worth more, and a run of right answers
// earns a bonus on top. Shared by every quiz game so a "1,000-point answer"
// means the same thing in Quiz Race and Live Trivia.

/** Points for a right answer given the instant the options open. */
export const MAX_POINTS = 1000;
/** Points for a right answer given on the last moment: being right always beats speed. */
export const MIN_CORRECT_POINTS = 500;
/** Bonus per answer in a run, from the second right answer in a row. */
export const STREAK_STEP = 100;
/** The bonus stops growing here, so one long run can't run away with the game. */
export const STREAK_BONUS_MAX = 500;

/**
 * Speed points for a right answer: MAX_POINTS at once, falling evenly to
 * MIN_CORRECT_POINTS at the deadline. `elapsedMs` is from the options opening.
 */
export function speedPoints(elapsedMs: number, limitMs: number): number {
  if (limitMs <= 0) return MAX_POINTS;
  const share = Math.min(1, Math.max(0, elapsedMs / limitMs));
  return Math.round(MAX_POINTS - (MAX_POINTS - MIN_CORRECT_POINTS) * share);
}

/** The bonus for a run of `streak` right answers in a row (this one included). */
export function streakBonus(streak: number): number {
  return Math.min(STREAK_BONUS_MAX, Math.max(0, streak - 1) * STREAK_STEP);
}
