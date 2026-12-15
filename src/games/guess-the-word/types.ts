import { z } from "zod";

// Guess the Word: teams take turns. One player on the team (the clue giver)
// sees a word on their phone and gets their team to say it before the clock
// runs out: by describing it without saying it (Describe mode) or by acting
// it out in silence (Charades mode). Each word guessed scores the team a point.
// Only the clue giver's phone ever sees the word while it is in play.

/**
 * lobby → ready (the TV names the team and clue giver) → turn (the clock runs;
 * got it / pass) → review (the turn's words for everyone) → ready for the
 * next team, or final after the last turn.
 */
export type Stage = "lobby" | "ready" | "turn" | "review" | "final";

/** Describe: talk around the word. Charades: act it out, no talking. */
export type Mode = "describe" | "charades";

/** Most phones in one game. */
export const MAX_PLAYERS = 100;
export const MIN_TEAMS = 2;
/** Four teams keep turns coming round often enough at a party. */
export const MAX_TEAMS = 4;
export const DEFAULT_TEAMS = 2;
export const MIN_SECONDS = 30;
export const MAX_SECONDS = 120;
export const DEFAULT_SECONDS = 60;
/** Rounds: every team plays one turn per round. */
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 5;
export const DEFAULT_ROUNDS = 2;
/** Passes a clue giver may use in one turn; null means no limit. */
export const MAX_PASSES = 10;
export const DEFAULT_PASSES = 3;

// ---------- Packs ----------

export const NAME_MAX = 80;
export const DESCRIPTION_MAX = 500;
/** Long enough for "Jollof rice at a wedding", short enough to read at a glance. */
export const WORD_MAX = 40;
export const MAX_WORDS = 500;
/** Fewer words than this and a two-team game runs dry in a round or two. */
export const MIN_WORDS = 20;
/** Below this, a long game may run out of words: a warning, not an error. */
export const COMFORTABLE_WORDS = 60;

export interface WordPack {
  id: string;
  name: string;
  description: string;
  words: string[];
}

export interface WordPackIssue {
  level: "error" | "warning";
  message: string;
}

/** The facts the Packs page shows for a word pack. */
export interface WordPackDetail {
  words: number;
}

// ---------- Game state ----------

export interface Player {
  id: string;
  name: string;
  avatar: string | null;
  /** Team slot, 1 to the game's team count. */
  team: number;
}

/** A word that came up in a turn, and whether the team got it. */
export interface TurnWord {
  word: string;
  correct: boolean;
}

/** One finished turn, for the host's end-of-game list. */
export interface TurnReport {
  team: number;
  giver: string;
  correct: number;
  passed: number;
}

export interface WordState {
  roomId: string;
  code: string;
  /** Bumped by every accepted command. */
  revision: number;
  /** Bumped on every stage change, so a stale host screen's command is refused. */
  stageId: number;
  stage: Stage;
  packName: string;
  mode: Mode;
  seconds: number;
  /** Teams in play. */
  teams: number;
  rounds: number;
  /** Passes allowed per turn; null for no limit. */
  passLimit: number | null;
  /** The pack's words, shuffled at the start. Words before `next` are used up. */
  deck: string[];
  /** The deck position of the word on the clue giver's phone (or the next to draw). */
  next: number;
  players: Player[];
  /** Team score by slot: scores[0] is team 1. */
  scores: number[];
  /** Turns started so far; the current turn is number `turn` (1-based). 0 in the lobby. */
  turn: number;
  /** Turns each team has had, by slot, so the clue giver rotates through the team. */
  turnsTaken: number[];
  /** The clue giver for the current turn; null when the team has nobody. */
  giverId: string | null;
  /** When the turn's clock runs out; null outside a turn. */
  deadline: number | null;
  /** This turn's words so far, in order. Hidden from the room until the review. */
  turnWords: TurnWord[];
  passes: number;
  history: TurnReport[];
}

export const hostCommand = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start") }),
  /** Start the clock (the clue giver can too). */
  z.object({ type: z.literal("go") }),
  /** Got it / pass for the word at deck position `card`, so a double tap can't score twice. */
  z.object({ type: z.literal("correct"), card: z.number().int().min(0) }),
  z.object({ type: z.literal("pass"), card: z.number().int().min(0) }),
  /** Stop the clock early. */
  z.object({ type: z.literal("endTurn") }),
  /** In the review: flip one of the turn's words between got it and missed. */
  z.object({ type: z.literal("fix"), index: z.number().int().min(0) }),
  /** In ready: someone else on the team gives clues (or the turn is skipped if nobody can). */
  z.object({ type: z.literal("skip") }),
  /** review → the next turn, or the final scores after the last. */
  z.object({ type: z.literal("next") }),
  z.object({ type: z.literal("finish") }),
]);

export const playerCommand = z.discriminatedUnion("type", [
  z.object({ type: z.literal("go") }),
  z.object({ type: z.literal("correct"), card: z.number().int().min(0) }),
  z.object({ type: z.literal("pass"), card: z.number().int().min(0) }),
]);

/** Commands only the platform sends (joins, avatars, the clock). */
export type SystemCommand =
  | { type: "join"; participantId: string; name: string; avatar?: string }
  | { type: "leave"; participantId: string }
  | { type: "avatar"; participantId: string; avatar: string }
  | { type: "timeout" };

export type HostCommand = z.infer<typeof hostCommand>;
export type PlayerCommand = z.infer<typeof playerCommand>;
export type Command = HostCommand | PlayerCommand | SystemCommand;

export const settings = z.object({
  mode: z.enum(["describe", "charades"]).default("describe"),
  teams: z.number().int().min(MIN_TEAMS).max(MAX_TEAMS).default(DEFAULT_TEAMS),
  seconds: z.number().int().min(MIN_SECONDS).max(MAX_SECONDS).default(DEFAULT_SECONDS),
  rounds: z.number().int().min(MIN_ROUNDS).max(MAX_ROUNDS).default(DEFAULT_ROUNDS),
  /** Passes per turn; null for no limit. */
  passes: z.number().int().min(0).max(MAX_PASSES).nullable().default(DEFAULT_PASSES),
});
export type Settings = z.infer<typeof settings>;
