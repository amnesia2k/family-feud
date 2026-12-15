import { z } from "zod";
import { MAX_OPTIONS, MAX_SECONDS, MIN_SECONDS, type QuizPack } from "../quiz/types.ts";

// Quiz Race: a question and its answers go up on the TV, every phone races to
// tap the right colour and shape, and faster right answers score more. After
// each question the TV charts how the room answered, then shows the
// scoreboard; the game ends on a podium and a report for the host.

/**
 * lobby → question (answers open after a short read) → reveal (the right
 * answer and how the room voted) → standings (top five) → the next question,
 * or final after the last one.
 */
export type Stage = "lobby" | "question" | "reveal" | "standings" | "final";

/** Seconds the question shows before the answers open, so everyone reads it first. */
export const READ_SECONDS = 3;
export const DEFAULT_SECONDS = 20;
/** Most phones in one race; the lobby lays out this many avatars. */
export const MAX_PLAYERS = 100;
/** Team mode splits the room into this many teams at most: one per palette slot. */
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 8;
export const DEFAULT_TEAMS = 2;
/** Shapes to tap, in order, for 2-Step Join. */
export const PATTERN_LENGTH = 4;

/** Classic: every phone for itself. Teams: phones are split into teams, and a team scores its players' average. */
export type Mode = "classic" | "teams";

export interface Player {
  id: string;
  name: string;
  avatar: string | null;
  /** Team slot (1 to MAX_TEAMS) in team mode; null in classic. */
  team: number | null;
}

/** One phone's answer to the current question. */
export interface Answer {
  choice: number;
  /** Server time it arrived, for speed points. */
  at: number;
}

/** What a player got from the last revealed question. */
export interface Result {
  correct: boolean;
  points: number;
}

/** How the room did on one played question, for the host's report. */
export interface QuestionReport {
  /** Index into the game's (possibly shuffled) pack. */
  index: number;
  /** Players in the game when it closed. */
  players: number;
  answered: number;
  correct: number;
}

export interface RaceState {
  roomId: string;
  code: string;
  /** Bumped by every accepted command. */
  revision: number;
  /** Bumped on every stage change, so a stale host screen's command is refused. */
  stageId: number;
  stage: Stage;
  /** A snapshot taken at the start, in play order: later edits to the pack don't change a running game. */
  pack: QuizPack;
  /** Answer time for questions that don't set their own. */
  seconds: number;
  mode: Mode;
  /** Teams in play (team mode); 0 in classic. */
  teams: number;
  /** Phones get a friendly party name instead of the one they typed. */
  friendlyNames: boolean;
  /** 2-Step Join: the shapes a phone must tap, in order, before it plays. Null when off. */
  pattern: number[] | null;
  /** The current question; -1 in the lobby. */
  index: number;
  /** When the answers open (epoch ms); null outside a question. */
  opensAt: number | null;
  /** When answering closes; null outside a question. */
  deadline: number | null;
  players: Player[];
  /** Phones that joined but haven't tapped the 2-Step Join pattern yet. They don't play. */
  pending: Player[];
  /** participantId → answer to the current question. Hidden until the reveal. */
  answers: Record<string, Answer>;
  scores: Record<string, number>;
  /** Right answers in a row, per player. */
  streaks: Record<string, number>;
  /** participantId → result of the last revealed question. */
  results: Record<string, Result>;
  /** Right answers per player over the game, for accuracy. */
  correct: Record<string, number>;
  /** Questions each player was in when they closed, for accuracy. */
  played: Record<string, number>;
  /** One entry per closed question, in play order. */
  history: QuestionReport[];
}

export const hostCommand = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start") }),
  /** Skip the rest of the clock and show the results now. */
  z.object({ type: z.literal("reveal") }),
  /** reveal → standings → next question (or final after the last). */
  z.object({ type: z.literal("next") }),
  z.object({ type: z.literal("finish") }),
]);

export const playerCommand = z.discriminatedUnion("type", [
  z.object({ type: z.literal("answer"), choice: z.number().int().min(0).max(MAX_OPTIONS - 1) }),
  /** 2-Step Join: the shapes tapped, in order. */
  z.object({ type: z.literal("verify"), pattern: z.array(z.number().int().min(0).max(MAX_OPTIONS - 1)).length(PATTERN_LENGTH) }),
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
  /** Answer time for questions that don't set their own. */
  seconds: z.number().int().min(MIN_SECONDS).max(MAX_SECONDS).default(DEFAULT_SECONDS),
  mode: z.enum(["classic", "teams"]).default("classic"),
  /** How many teams in team mode; ignored in classic. */
  teams: z.number().int().min(MIN_TEAMS).max(MAX_TEAMS).default(DEFAULT_TEAMS),
  /** Play the questions in a random order. */
  shuffle: z.boolean().default(false),
  friendlyNames: z.boolean().default(false),
  twoStep: z.boolean().default(false),
});
export type Settings = z.infer<typeof settings>;
