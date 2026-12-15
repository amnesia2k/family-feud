// Which games have rules to show, for server and client code alike. The
// rules themselves live in game-rules-button.tsx (a client component).

/** Games whose rules are written. A game joins this list when it ships. */
export const GAMES_WITH_RULES = ["survey-says", "quiz-race", "guess-the-word"] as const;

export type RulesGameId = (typeof GAMES_WITH_RULES)[number];

/** Whether a game has rules to show yet. */
export function hasRules(gameId: string): gameId is RulesGameId {
  return (GAMES_WITH_RULES as readonly string[]).includes(gameId);
}

