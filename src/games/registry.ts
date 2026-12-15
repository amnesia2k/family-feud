import type { AnyGamePlugin } from "../platform/game-plugin.ts";
import { GUESS_THE_WORD_ID, guessTheWordPlugin } from "./guess-the-word/plugin.ts";
import { QUICK_POLL_ID, quickPollPlugin } from "./quick-poll/plugin.ts";
import { QUIZ_RACE_ID, quizRacePlugin } from "./quiz-race/plugin.ts";
import { surveySaysPlugin, SURVEY_SAYS_ID } from "./survey-says/plugin.ts";

// Every game the platform can run. Adding a game means adding it here (and
// to the client registry for its screens); no Convex function or page names
// a game.

const GAMES: Record<string, AnyGamePlugin> = {
  [SURVEY_SAYS_ID]: surveySaysPlugin,
  [QUIZ_RACE_ID]: quizRacePlugin,
  [GUESS_THE_WORD_ID]: guessTheWordPlugin,
  // Dev-only stub (devOnly): proves a second game plugs in. See docs/m3-plan.md step 7.
  [QUICK_POLL_ID]: quickPollPlugin,
};

/** Rooms and packs saved before games had IDs are all Survey Says. */
export const LEGACY_GAME_ID = SURVEY_SAYS_ID;

/** The plugin for a game ID, or null if no such game exists. */
export function findGame(gameId: string): AnyGamePlugin | null {
  return GAMES[gameId] ?? null;
}

/** The plugin for a stored room or pack (missing `gameId` means a legacy Survey Says row). */
export function gameOf(row: { gameId?: string }): AnyGamePlugin {
  const game = findGame(row.gameId ?? LEGACY_GAME_ID);
  if (!game) throw new Error(`Unknown game "${row.gameId}".`);
  return game;
}

/** Every registered game, test games included, in registry order. */
export function allGames(): AnyGamePlugin[] {
  return Object.values(GAMES);
}

/** Games that take question packs, in registry order (the Packs page lists them all). */
export function packGames(): AnyGamePlugin[] {
  return Object.values(GAMES).filter((g) => g.packs !== undefined && !g.devOnly);
}

/** The game that ships the built-in pack `packId`, or null if no game does. */
export function builtInPackGame(packId: string): AnyGamePlugin | null {
  return Object.values(GAMES).find((g) => g.packs !== undefined && packId in g.packs.builtIn) ?? null;
}

/** Whether `packId` names a pack some game ships with (those are read-only). */
export function isBuiltInPack(packId: string): boolean {
  return Object.values(GAMES).some((g) => g.packs !== undefined && packId in g.packs.builtIn);
}
