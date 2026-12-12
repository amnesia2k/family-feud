import { z } from "zod";

// Quick Poll: the host asks a question with a few options, every phone votes
// before the clock runs out, and the board reveals the tally. Picking the
// crowd's favourite earns a point. A dev-only stub that proves the platform
// (player join, a deadline, hidden-until-reveal data, avatars, a leaderboard)
// works for a game that isn't Survey Says.

export type Stage = "lobby" | "voting" | "revealed" | "finished";

export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 4;
export const MIN_SECONDS = 5;
export const MAX_SECONDS = 120;
export const DEFAULT_SECONDS = 20;
export const QUESTION_MAX = 120;
export const OPTION_MAX = 40;
/** Most phones in one poll; the board lays out this many avatars. */
export const MAX_PLAYERS = 40;

export interface Player {
  id: string;
  name: string;
  avatar: string | null;
}

export interface Poll {
  question: string;
  options: string[];
  seconds: number;
}

export interface PollState {
  roomId: string;
  code: string;
  /** Bumped by every accepted command. */
  revision: number;
  /** Bumped on every stage change, so a stale host screen's command is refused. */
  stageId: number;
  stage: Stage;
  players: Player[];
  /** Polls asked so far, counting the current one. */
  round: number;
  poll: Poll | null;
  /** When voting closes (epoch ms); null outside voting. */
  deadline: number | null;
  /** participantId → option index. Hidden from the board and phones until the reveal. */
  votes: Record<string, number>;
  /** participantId → points (one per poll where they picked the favourite). */
  scores: Record<string, number>;
}

export const pollInput = z.object({
  question: z.string().trim().min(1, "Ask a question.").max(QUESTION_MAX),
  options: z.array(z.string().trim().min(1, "Fill in every option.").max(OPTION_MAX)).min(MIN_OPTIONS, `Give at least ${MIN_OPTIONS} options.`).max(MAX_OPTIONS),
  seconds: z.number().int().min(MIN_SECONDS).max(MAX_SECONDS),
});

export const hostCommand = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ask"), poll: pollInput }),
  z.object({ type: z.literal("reveal") }),
  z.object({ type: z.literal("finish") }),
]);

export const playerCommand = z.object({ type: z.literal("vote"), option: z.number().int().min(0).max(MAX_OPTIONS - 1) });

/** Commands only the platform sends (joins, avatars, the clock). */
export type SystemCommand =
  | { type: "join"; participantId: string; name: string; avatar?: string }
  | { type: "leave"; participantId: string }
  | { type: "avatar"; participantId: string; avatar: string }
  | { type: "timeout" };

export type Command = z.infer<typeof hostCommand> | z.infer<typeof playerCommand> | SystemCommand;

export const settings = z.object({
  /** Default seconds per poll; each poll can change it. */
  seconds: z.number().int().min(MIN_SECONDS).max(MAX_SECONDS).default(DEFAULT_SECONDS),
});
export type Settings = z.infer<typeof settings>;
