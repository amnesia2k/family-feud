import { z } from "zod";
import { gameRulesSchema } from "./rules.ts";
import type { TeamId } from "./types.ts";

// Commands every client may send. The server checks role and room before the
// engine sees them; the engine checks stage and payload.

const team = z.enum(["A", "B"]);
const answerRef = z.string().min(1).max(64).nullable();

export const hostCommandSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start") }),
  /** Lobby only: replace this game's rules. */
  z.object({ type: z.literal("setRules"), rules: gameRulesSchema }),
  z.object({ type: z.literal("openBuzzers") }),
  z.object({ type: z.literal("showQuestion"), visible: z.boolean() }),
  z.object({ type: z.literal("clockStart"), seconds: z.number().int().min(3).max(120) }),
  z.object({ type: z.literal("clockReset") }),
  z.object({ type: z.literal("forceBuzz"), team }),
  z.object({ type: z.literal("faceoffJudge"), answerId: answerRef }),
  z.object({ type: z.literal("playOrPass"), choice: z.enum(["play", "pass"]) }),
  z.object({ type: z.literal("reveal"), answerId: z.string().min(1).max(64) }),
  z.object({ type: z.literal("strike") }),
  z.object({ type: z.literal("stealJudge"), answerId: answerRef }),
  z.object({ type: z.literal("revealRemaining"), answerId: z.string().min(1).max(64).optional() }),
  z.object({ type: z.literal("next") }),
  /** A team reached the target before the last round: play the next round anyway. */
  z.object({ type: z.literal("playOn") }),
  z.object({ type: z.literal("sdJudge"), hit: z.boolean() }),
  z.object({
    type: z.literal("sdAddQuestion"),
    prompt: z.string().trim().min(1, "Write the question.").max(300),
    answer: z.object({
      label: z.string().trim().min(1, "Write the No. 1 answer.").max(80),
      points: z.number().int().min(1).max(100),
      aliases: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
    }),
  }),
  z.object({ type: z.literal("sdNextQuestion") }),
  z.object({ type: z.literal("faceoffOverride"), team }),
  z.object({ type: z.literal("undo") }),
  z.object({ type: z.literal("endGame") }),
  z.object({ type: z.literal("adjustScore"), team, delta: z.number().int().min(-1000).max(1000) }),
  z.object({ type: z.literal("renameTeam"), team, name: z.string().max(60) }),
  z.object({
    type: z.literal("fmBegin"),
    players: z.tuple([z.string().trim().min(1).max(40), z.string().trim().min(1).max(40)]),
    secondPlayerAway: z.literal(true),
  }),
  z.object({ type: z.literal("fmStartClock") }),
  z.object({
    type: z.literal("fmCapture"),
    question: z.number().int().min(0).max(9),
    text: z.string().trim().max(80),
    answerId: answerRef.optional(),
  }),
  z.object({ type: z.literal("fmPass"), question: z.number().int().min(0).max(9) }),
  z.object({ type: z.literal("fmDuplicate") }),
  z.object({ type: z.literal("fmEndTurn") }),
  z.object({
    type: z.literal("fmJudge"),
    question: z.number().int().min(0).max(9),
    judgement: z.enum(["match", "none", "duplicate"]),
    answerId: answerRef.optional(),
  }),
  z.object({ type: z.literal("fmConfirmJudging") }),
  z.object({ type: z.literal("fmRevealNext") }),
  z.object({ type: z.literal("fmHideFirst") }),
  z.object({ type: z.literal("fmStartSecond"), secondPlayerBack: z.literal(true) }),
]);

export type HostCommand = z.infer<typeof hostCommandSchema>;

export type SystemCommand =
  /** `name` creates/renames the team; without it the phone rejoins an existing named team. `avatar` is its picked look. */
  | { type: "claimTeam"; team: TeamId; name?: string; avatar?: string }
  /** A team phone changes its look (the lobby lets it). */
  | { type: "setAvatar"; team: TeamId; avatar: string }
  | { type: "releaseTeam"; team: TeamId }
  | { type: "fmTimeout" }
  | { type: "clockTimeout" };

export type TeamCommand = { type: "buzz"; windowId: string };

export type Actor = { role: "host" } | { role: "team"; team: TeamId } | { role: "system" };

export type Command = HostCommand | SystemCommand | TeamCommand;

/** Envelope a client sends with each command. */
export const envelopeSchema = z.object({
  actionId: z.string().min(8).max(64),
  /** Stage the sender saw; required for host commands. */
  stageId: z.number().int().nonnegative().optional(),
  command: z.unknown(),
});

export const teamCommandSchema = z.object({ type: z.literal("buzz"), windowId: z.string().min(1).max(64) });

export interface Ack {
  ok: boolean;
  error?: string;
  /** Machine-readable rejection reason (stale, locked, duplicate, ...). */
  code?: string;
  revision?: number;
  duplicateAction?: boolean;
}
