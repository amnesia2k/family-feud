// Rule constants and the explicit rulings the engine encodes.
//
// Rulings marked "PENDING FOOTAGE" were chosen from the public format
// description and still need a timestamped check against broadcast episodes
// (see docs/rules-decisions.md). Each one is a single flag, so a change after
// the footage review is a one-line edit plus the matching acceptance test.

export const RULES = {
  /** Point multipliers for the four main-game boards. */
  multipliers: [1, 1, 2, 3] as const,
  /** Main-game target, checked only after a round pot is awarded. */
  target: 300,
  /** Maximum entries on one main-game board. */
  maxBoardAnswers: 8,
  /** Every question in every section has exactly this many answers. */
  answersPerQuestion: 8,
  /** Survey size per question. Counts above this total are rejected. */
  surveySize: 100,

  // ----- Face-off -----
  /**
   * When both opening face-off players miss, play goes down the line (TV
   * format): the next player from each team answers in turn, starting with
   * the team that buzzed, until someone finds a board answer.
   * Set to false to reset instead: a new buzzer window opens for the next
   * pair on the same question.
   */
  faceoffAlternateOnDoubleMiss: true,
  /**
   * Down the line, the first answer found on the board wins control outright,
   * whatever its rank. Set to false to give the other side one chance to
   * beat it (as in the opening pair). PENDING FOOTAGE.
   */
  faceoffDownLineFirstAnswerWins: true,
  /**
   * When both face-off answers have the same survey count, the answer given
   * first wins control, and any answer tied with the top count counts as the
   * No. 1 answer. Set to false to break ties by the order in the pack.
   * A second team naming an answer that is already revealed is judged as a
   * miss. The moderator can still override the result before play or pass.
   */
  faceoffTieGoesToFirstAnswer: true,

  // ----- Board play -----
  /**
   * Seconds a player has to start answering during board play before the
   * moderator calls a strike. A guideline the moderator counts out loud;
   * the app does not time it.
   */
  boardAnswerSeconds: 5,
  /**
   * Answer clock on the TV board (main game and Sudden Death). The moderator
   * picks a length, starts it, and resets it; it never calls a strike itself.
   */
  answerClockSeconds: 10,
  answerClockChoices: [5, 10, 15, 20, 30] as const,

  // ----- Steal -----
  /**
   * Modern (Steve Harvey era) format: a successful steal answer is revealed
   * to confirm the steal, but its points do NOT join the pot. The stealing
   * team takes the pot as banked. Earlier eras counted it; set to true for that.
   */
  stealAnswerAddsToPot: false,

  // ----- Sudden Death -----
  /** Only the No. 1 answer qualifies. */
  suddenDeathTopOnly: true,
  /**
   * Scoring: the Sudden Death winner adds the No. 1 answer's count times this
   * multiplier to their score. Victory is separate: naming the No. 1 answer
   * wins the main game outright. There is NO second target check, so the
   * winner's total may stay under the target. PENDING FOOTAGE (score treatment).
   * When both answers miss, the next pair faces off on the same question.
   */
  suddenDeathMultiplier: 3,
  suddenDeathAwardsPoints: true,

  // ----- Fast Money -----
  fastMoneySeconds: [20, 25] as const,
  fastMoneyQuestions: 5,
  fastMoneyTarget: 200,
  /**
   * TV experience: player two always plays, even when player one has already
   * reached the target (the win then shows during player two's reveal).
   * Set to true for the shortcut where player one can win alone.
   */
  fastMoneyFirstPlayerCanWinAlone: false,
  /**
   * When the combined total crosses the target mid-reveal, the win is shown
   * immediately and the moderator may keep revealing the remaining answers.
   * PENDING FOOTAGE.
   */
  fastMoneyContinueRevealAfterWin: true,
} as const;

export const MAIN_ROUNDS = RULES.multipliers.length;

export function multiplierFor(roundIndex: number): number {
  return RULES.multipliers[roundIndex] ?? 1;
}

export function fastMoneySeconds(turn: 0 | 1): number {
  return RULES.fastMoneySeconds[turn];
}

/** Pot value for a set of scored base points in a round with a multiplier. */
export function potValue(basePoints: number, multiplier: number): number {
  return basePoints * multiplier;
}

/** Main-game threshold check (inclusive). */
export function reachesTarget(score: number): boolean {
  return score >= RULES.target;
}

/** Fast Money win boundary (inclusive: exactly 200 wins). */
export function fastMoneyWins(total: number): boolean {
  return total >= RULES.fastMoneyTarget;
}
