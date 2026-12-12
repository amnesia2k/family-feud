// Rule constants and the explicit rulings the engine encodes.
//
// Two kinds of rule live here:
// - RULES: fixed for every game (board size, survey size, tie-breaking, ...).
// - GameRules: the moderator picks these per game when creating it, and can
//   adjust them in the lobby until the game starts. DEFAULT_RULES (the TV
//   format) is what a game gets when nobody changes anything. Each game keeps
//   its own copy in its state, so later default changes never alter a game.
//
// Rulings marked "PENDING FOOTAGE" were chosen from the public format
// description and still need a timestamped check against broadcast episodes
// (see docs/rules-decisions.md).

import { z } from "zod";

export const RULES = {
  /** Maximum entries on one main-game board. */
  maxBoardAnswers: 8,
  /** Most answers a question can have, in every section (one board's worth). */
  maxAnswers: 8,
  /** Fewest answers a question can have. Empty answer rows don't count. */
  minAnswers: 3,
  /** Survey size per question. Counts above this total are rejected. */
  surveySize: 100,

  // ----- Face-off -----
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
   * moderator calls a strike. A guideline the moderator counts out loud.
   */
  boardAnswerSeconds: 5,
  /** Lengths offered for the moderator's answer clock. */
  answerClockChoices: [5, 10, 15, 20, 30] as const,

  // ----- Sudden Death -----
  /** Only the No. 1 answer qualifies. */
  suddenDeathTopOnly: true,
  /**
   * Victory is separate from scoring: naming the No. 1 answer wins the main
   * game outright. There is NO second target check, so the winner's total may
   * stay under the target. PENDING FOOTAGE (score treatment).
   */
  suddenDeathAwardsPoints: true,

  // ----- Fast Money -----
  fastMoneyQuestions: 5,
  /**
   * When the combined total crosses the target mid-reveal, the win is shown
   * immediately and the moderator may keep revealing the remaining answers.
   * PENDING FOOTAGE.
   */
  fastMoneyContinueRevealAfterWin: true,
} as const;

// ---------- Per-game rules ----------

/** Fewest and most main rounds a game can have. */
export const ROUND_LIMITS = { min: 1, max: 10 } as const;

export const gameRulesSchema = z.object({
  /** One multiplier per main round; the length is the number of rounds. */
  multipliers: z.array(z.number().int().min(1).max(5)).min(ROUND_LIMITS.min).max(ROUND_LIMITS.max),
  /** Main-game target, checked only after a round pot is awarded. */
  target: z.number().int().min(10).max(5000),
  /**
   * Reaching the target before the last round does not end the game by
   * itself: the moderator either ends the main game or plays the next round.
   * After the last round the leader at or over the target wins; a tie at the
   * top goes to Sudden Death. False: the game ends at the target (TV format).
   */
  canPlayOnAfterTarget: z.boolean(),
  /**
   * When both opening face-off players miss, play goes down the line (TV
   * format): the next player from each team answers in turn, starting with
   * the team that buzzed, until someone finds a board answer.
   * False: a new buzzer window opens for the next pair on the same question.
   */
  faceoffAlternateOnDoubleMiss: z.boolean(),
  /**
   * Modern format (false): a successful steal answer is revealed to confirm
   * the steal, but its points do NOT join the pot. True: they count.
   */
  stealAnswerAddsToPot: z.boolean(),
  /** The Sudden Death winner adds the No. 1 answer's count times this. */
  suddenDeathMultiplier: z.number().int().min(1).max(5),
  /** Clock length for Fast Money player 1 and player 2. */
  fastMoneySeconds: z.tuple([z.number().int().min(5).max(120), z.number().int().min(5).max(120)]),
  fastMoneyTarget: z.number().int().min(10).max(1000),
  /**
   * False (TV): player two always plays, even when player one has already
   * reached the target. True: player one can win alone.
   */
  fastMoneyFirstPlayerCanWinAlone: z.boolean(),
  /** Starting length of the moderator's answer clock. */
  answerClockSeconds: z.number().int().min(3).max(120),
});

export type GameRules = z.infer<typeof gameRulesSchema>;

/** The TV format. Games get these unless the moderator changes them. */
export const DEFAULT_RULES: GameRules = {
  multipliers: [1, 1, 2, 3],
  target: 300,
  canPlayOnAfterTarget: false,
  faceoffAlternateOnDoubleMiss: true,
  stealAnswerAddsToPot: false,
  suddenDeathMultiplier: 3,
  fastMoneySeconds: [20, 25],
  fastMoneyTarget: 200,
  fastMoneyFirstPlayerCanWinAlone: false,
  answerClockSeconds: 10,
};

export interface RulesPreset {
  id: string;
  name: string;
  description: string;
  rules: GameRules;
}

export const RULE_PRESETS: RulesPreset[] = [
  {
    id: "tv",
    name: "TV Classic",
    description: "4 rounds (1×, 1×, 2×, 3×). The game ends as soon as a team reaches 300.",
    rules: DEFAULT_RULES,
  },
  {
    id: "party",
    name: "Party (5 players)",
    description: "5 rounds (1×, 1×, 2×, 2×, 3×) so every player gets a face-off. Reaching 300 lets you play on.",
    rules: { ...DEFAULT_RULES, multipliers: [1, 1, 2, 2, 3], canPlayOnAfterTarget: true },
  },
];

/** The preset these rules match exactly, if any. */
export function matchingPreset(rules: GameRules): RulesPreset | null {
  return RULE_PRESETS.find((p) => JSON.stringify(p.rules) === JSON.stringify(rules)) ?? null;
}

/** Parses untrusted rules; anything missing falls back to the default. */
export function parseRules(input: unknown): { rules: GameRules } | { error: string } {
  const merged = input && typeof input === "object" && !Array.isArray(input) ? { ...DEFAULT_RULES, ...input } : input;
  const r = gameRulesSchema.safeParse(merged);
  if (!r.success) {
    const issue = r.error.issues[0];
    return { error: `Invalid rule ${issue.path.join(".") || "settings"}: ${issue.message}` };
  }
  return { rules: r.data };
}

/** A pack must have at least one main question per round. */
export function packFitsRules(mainQuestions: number, rules: GameRules): string | null {
  const rounds = rules.multipliers.length;
  if (mainQuestions >= rounds) return null;
  return `These rules need ${rounds} main questions, but the pack has ${mainQuestions}. Add questions to the pack or play fewer rounds.`;
}

/** Pot value for a set of scored base points in a round with a multiplier. */
export function potValue(basePoints: number, multiplier: number): number {
  return basePoints * multiplier;
}

/** "1×, 1×, 2×, 3×" */
export function multiplierList(rules: GameRules): string {
  return rules.multipliers.map((m) => `${m}×`).join(", ");
}
