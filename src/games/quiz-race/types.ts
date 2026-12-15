import { z } from "zod";
import { MAX_OPTIONS, MAX_SECONDS, MIN_SECONDS, type QuizPack } from "../quiz/types.ts";

// Quiz Race: a question and its options go up on the TV, every phone races to
// tap the right one, and faster right answers score more. After each question
// the board shows the answer, then the standings; the game ends on a podium.

/**
 * lobby → question (answers open after a short read) → reveal (the right
 * answer and how the room voted) → standings (top five) → the next question,
 * or final after the last one.
 */
export type Stage = "lobby" | "question" | "reveal" | "standings" | "final";

/** Seconds the question shows before the options open, so everyone reads it first. */
export const READ_SECONDS = 3;
export const DEFAULT_SECONDS = 20;
/** Most phones in one race; the lobby lays out this many avatars. */
export const MAX_PLAYERS = 100;

export interface Player {
  id: string;
  name: string;
  avatar: string | null;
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

export interface RaceState {
  roomId: string;
  code: string;
  /** Bumped by every accepted command. */
  revision: number;
  /** Bumped on every stage change, so a stale host screen's command is refused. */
  stageId: number;
  stage: Stage;
  /** A snapshot taken at the start: later edits to the pack don't change a running game. */
  pack: QuizPack;
  /** Answer time for questions that don't set their own. */
  seconds: number;
  /** The current question; -1 in the lobby. */
  index: number;
  /** When the options open (epoch ms); null outside a question. */
  opensAt: number | null;
  /** When answering closes; null outside a question. */
  deadline: number | null;
  players: Player[];
  /** participantId → answer to the current question. Hidden until the reveal. */
  answers: Record<string, Answer>;
  scores: Record<string, number>;
  /** Right answers in a row, per player. */
  streaks: Record<string, number>;
  /** participantId → result of the last revealed question. */
  results: Record<string, Result>;
}

export const hostCommand = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start") }),
  /** Close answering early (everyone the host is waiting for has given up). */
  z.object({ type: z.literal("reveal") }),
  /** reveal → standings → next question (or final after the last). */
  z.object({ type: z.literal("next") }),
  z.object({ type: z.literal("finish") }),
]);

export const playerCommand = z.object({ type: z.literal("answer"), choice: z.number().int().min(0).max(MAX_OPTIONS - 1) });

/** Commands only the platform sends (joins, avatars, the clock). */
export type SystemCommand =
  | { type: "join"; participantId: string; name: string; avatar?: string }
  | { type: "leave"; participantId: string }
  | { type: "avatar"; participantId: string; avatar: string }
  | { type: "timeout" };

export type HostCommand = z.infer<typeof hostCommand>;
export type Command = HostCommand | z.infer<typeof playerCommand> | SystemCommand;

export const settings = z.object({
  /** Answer time for questions that don't set their own. */
  seconds: z.number().int().min(MIN_SECONDS).max(MAX_SECONDS).default(DEFAULT_SECONDS),
});
export type Settings = z.infer<typeof settings>;
