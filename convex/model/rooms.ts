import { applyCommand } from "../../src/games/survey-says/engine.ts";
import type { Ack, Actor, Command } from "../../src/games/survey-says/protocol.ts";
import type { GameState, TeamId } from "../../src/games/survey-says/types.ts";
import type { Presence } from "../../src/games/survey-says/views.ts";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { presence } from "../presence";
import { requireHost } from "./auth";
import { currentUser, type UserDoc } from "./users";
import { ErrorCode, fail } from "./errors";
import { sha256Hex } from "./tokens";

export type RoomDoc = Doc<"rooms"> & { state: GameState };

/** Presence user IDs: one per team phone, plus the TV. */
export const PRESENCE_USERS = ["A", "B", "display"] as const;
export type PresenceUser = (typeof PRESENCE_USERS)[number];

export async function getRoom(ctx: QueryCtx, roomId: Id<"rooms">): Promise<RoomDoc> {
  const room = await ctx.db.get(roomId);
  if (!room) fail(ErrorCode.roomNotFound, "Room not found.");
  return room as RoomDoc;
}

export async function getRoomByCode(ctx: QueryCtx, code: string): Promise<RoomDoc | null> {
  const room = await ctx.db
    .query("rooms")
    .withIndex("by_code", (q) => q.eq("code", code.trim().toUpperCase()))
    .unique();
  return room as RoomDoc | null;
}

/** The room, if the signed-in host owns it. */
export async function getOwnedRoom(ctx: QueryCtx, roomId: Id<"rooms">): Promise<{ room: RoomDoc; host: UserDoc }> {
  await requireHost(ctx);
  const host = await currentUser(ctx);
  const room = await getRoom(ctx, roomId);
  if (host === null || room.ownerId !== host._id) fail(ErrorCode.notRoomHost, "Only this game's host can do that.");
  return { room, host };
}

/**
 * Delete up to `budget` of a room's phone sessions and command records, before
 * the room itself goes. `finished` is false while some are left.
 */
export async function deleteRoomChildren(
  ctx: MutationCtx,
  roomId: Id<"rooms">,
  budget: number,
): Promise<{ deleted: number; finished: boolean }> {
  const sessions = await ctx.db
    .query("teamSessions")
    .withIndex("by_room_and_team", (q) => q.eq("roomId", roomId))
    .take(budget);
  for (const s of sessions) await ctx.db.delete(s._id);
  const left = budget - sessions.length;
  if (left <= 0) return { deleted: sessions.length, finished: false };
  const actions = await ctx.db
    .query("actions")
    .withIndex("by_room_and_action", (q) => q.eq("roomId", roomId))
    .take(left);
  for (const a of actions) await ctx.db.delete(a._id);
  return { deleted: sessions.length + actions.length, finished: actions.length < left };
}

/** The team a phone's token holds in this room, or null if it holds none. */
export async function teamForToken(ctx: QueryCtx, roomId: Id<"rooms">, token: string | undefined): Promise<TeamId | null> {
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const session = await ctx.db
    .query("teamSessions")
    .withIndex("by_room_and_token", (q) => q.eq("roomId", roomId).eq("tokenHash", tokenHash))
    .unique();
  return session?.team ?? null;
}

/** Which team phones and TV are connected now, from the presence component. */
export async function roomPresence(ctx: QueryCtx, roomId: Id<"rooms">): Promise<Presence> {
  const online = new Set((await presence.listRoom(ctx, roomId, true)).map((p) => p.userId));
  return { A: online.has("A"), B: online.has("B"), display: online.has("display") };
}

/**
 * Run one command through the pure engine and save the result. Convex runs
 * each mutation as a serializable transaction, so two commands for one room
 * can never interleave: this replaces the old per-room queue.
 *
 * With an `actionId`, a repeat of an already-applied command returns the
 * first result instead of running again.
 */
export async function runCommand(
  ctx: MutationCtx,
  room: RoomDoc,
  actor: Actor,
  command: Command,
  opts: { actionId?: string; stageId?: number } = {},
): Promise<Ack> {
  const { actionId } = opts;
  if (actionId) {
    const prior = await ctx.db
      .query("actions")
      .withIndex("by_room_and_action", (q) => q.eq("roomId", room._id).eq("actionId", actionId))
      .unique();
    if (prior) return { ...prior.result, duplicateAction: true };
  }

  const now = Date.now();
  const result = applyCommand(room.state, actor, command, now, opts.stageId);
  const ack: Ack = result.ok ? { ok: true, revision: result.state.revision } : { ok: false, error: result.error, code: result.code };

  if (result.ok) {
    await ctx.db.patch(room._id, { state: result.state, revision: result.state.revision, updatedAt: now });
    await scheduleTimers(ctx, room._id, room.state, result.state);
  }
  if (actionId) await ctx.db.insert("actions", { roomId: room._id, actionId, result: ack, createdAt: now });
  return ack;
}

type TimerKind = "clock" | "fastMoney";

/** The deadline each timer is counting to, or null when it isn't running. */
export function timerDeadline(state: GameState, kind: TimerKind): number | null {
  if (kind === "clock") return state.clock?.deadline ?? null;
  if (state.stage !== "fmTurn" || !state.fastMoney) return null;
  const turn = state.fastMoney.turns[state.fastMoney.turn];
  return turn.status === "running" ? turn.deadline : null;
}

/**
 * When a command starts a countdown, schedule the expiry for its deadline.
 * Nothing is cancelled when a clock is reset or restarted: the expiry checks
 * the deadline it was scheduled for and does nothing if it no longer matches.
 */
async function scheduleTimers(ctx: MutationCtx, roomId: Id<"rooms">, before: GameState, after: GameState) {
  for (const kind of ["clock", "fastMoney"] as const) {
    const deadline = timerDeadline(after, kind);
    if (deadline !== null && deadline !== timerDeadline(before, kind)) {
      await ctx.scheduler.runAt(deadline, internal.rooms.expireTimer, { roomId, kind, deadline });
    }
  }
}
