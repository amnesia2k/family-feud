import { v } from "convex/values";
import { findGame } from "../src/games/registry.ts";
import type { Ack } from "../src/platform/ack.ts";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";
import { ErrorCode, fail } from "./model/errors";
import { loadGamePack } from "./model/packs";
import { getOwnedRoom, getRoom, roomGame, roomOnline, runCommand, type RoomDoc } from "./model/rooms";
import { newRoomCode } from "./model/tokens";
import { currentUser, ensureUser } from "./model/users";
import { actionIdArg, isValidActionId, teamArg } from "./model/validators";
import { roomLook } from "./model/look";

// Rooms for every game. Nothing here names a game: each room's plugin
// (src/games/registry.ts) creates its state, runs its commands, and decides
// what each screen sees.

/** Tries before giving up on finding an unused room code. */
const CODE_ATTEMPTS = 20;
/** How many recent games the host home page lists. */
const RECENT_ROOMS = 20;

/** Start a new game of `gameId`, from one of the host's packs (or a built-in one) if the game uses packs. */
export const create = mutation({
  args: {
    gameId: v.string(),
    packId: v.optional(v.string()),
    /** The game's own settings; its plugin validates them. */
    settings: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const host = await ensureUser(ctx);
    const game = findGame(args.gameId);
    if (!game) fail(ErrorCode.invalidInput, "No such game.");
    const parsed = game.settings.safeParse(args.settings ?? {});
    if (!parsed.success) fail(ErrorCode.invalidInput, parsed.error.issues[0]?.message ?? "Invalid game settings.");

    let pack: unknown = null;
    if (game.packs) {
      if (!args.packId) fail(ErrorCode.invalidInput, "Pick a question pack.");
      pack = await loadGamePack(ctx, host._id, game, args.packId);
    }
    const blocked = game.checkStart?.(parsed.data, pack) ?? null;
    if (blocked) fail(ErrorCode.invalidInput, blocked);

    const code = await unusedCode(ctx);
    const now = Date.now();
    // The state carries its own room ID, which exists only after the insert.
    const roomId = await ctx.db.insert("rooms", { code, gameId: game.id, ownerId: host._id, state: null, revision: 0, updatedAt: now });
    const state = game.create({ roomId, code, settings: parsed.data, pack, now });
    await ctx.db.patch(roomId, { state, revision: game.revision(state) });
    return { roomId, code };
  },
});

async function unusedCode(ctx: Parameters<typeof getRoom>[0]): Promise<string> {
  for (let i = 0; i < CODE_ATTEMPTS; i++) {
    const code = newRoomCode();
    const taken = await ctx.db
      .query("rooms")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (!taken) return code;
  }
  fail(ErrorCode.roomCodesExhausted, "Couldn't find a free room code. Try again.");
}

/** The signed-in host's recent games, newest first. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const host = await currentUser(ctx);
    if (host === null) return [];
    const rooms = await ctx.db
      .query("rooms")
      .withIndex("by_owner_and_updated", (q) => q.eq("ownerId", host._id))
      .order("desc")
      .take(RECENT_ROOMS);
    return rooms.map((room) => {
      const game = roomGame(room);
      return { id: room._id, code: room.code, gameId: game.id, gameName: game.name, updatedAt: room.updatedAt, ...game.summary(room.state) };
    });
  },
});

/**
 * Everything the host console shows, including hidden answers. Only the
 * room's host gets the view; everyone else gets a status the page can explain
 * (a wrong link is a normal event, not an error).
 */
export const hostRoom = query({
  args: { roomId: v.string() },
  handler: async (ctx, { roomId: raw }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { status: "signedOut" as const };
    const roomId = ctx.db.normalizeId("rooms", raw);
    const room = roomId ? await ctx.db.get(roomId) : null;
    if (!room) return { status: "notFound" as const };
    const host = await currentUser(ctx);
    if (host === null || room.ownerId !== host._id) return { status: "forbidden" as const };
    const game = roomGame(room);
    return { status: "ok" as const, gameId: game.id, view: game.hostView(room.state, await roomOnline(ctx, room._id)), look: await roomLook(ctx, room) };
  },
});

/** The TV board. Public: each game's display view leaves out what the room may not see. */
export const displayRoom = query({
  args: { roomId: v.string() },
  handler: async (ctx, { roomId: raw }) => {
    const roomId = ctx.db.normalizeId("rooms", raw);
    const room = roomId ? await ctx.db.get(roomId) : null;
    if (!room) return { status: "notFound" as const };
    const game = roomGame(room);
    return { status: "ok" as const, gameId: game.id, view: game.displayView(room.state, await roomOnline(ctx, room._id)), look: await roomLook(ctx, room) };
  },
});

/**
 * Apply one host command. Game-rule rejections come back as `{ ok: false, code }`
 * (the console shows them); bad auth or input throws.
 */
export const command = mutation({
  args: { roomId: v.id("rooms"), actionId: actionIdArg, stageId: v.number(), command: v.any() },
  handler: async (ctx, { roomId, actionId, stageId, command }): Promise<Ack> => {
    const { room } = await getOwnedRoom(ctx, roomId);
    if (!isValidActionId(actionId)) fail(ErrorCode.invalidInput, "Malformed command.");
    const parsed = roomGame(room).hostCommand.safeParse(command);
    if (!parsed.success) return { ok: false, error: "Unknown or invalid command.", code: "invalid" };
    return runCommand(ctx, room, { role: "host" }, parsed.data, { actionId: `h:${actionId}`, stageId });
  },
});

/** Free a team slot (lost or swapped phone). That phone's token stops working at once. */
export const releaseTeam = mutation({
  args: { roomId: v.id("rooms"), team: teamArg },
  handler: async (ctx, { roomId, team }): Promise<Ack> => {
    const { room } = await getOwnedRoom(ctx, roomId);
    const ack = await runCommand(ctx, room, { role: "system" }, { type: "releaseTeam", team });
    if (ack.ok) {
      const sessions = await ctx.db
        .query("teamSessions")
        .withIndex("by_room_and_team", (q) => q.eq("roomId", roomId).eq("team", team))
        .collect();
      for (const s of sessions) await ctx.db.delete(s._id);
    }
    return ack;
  },
});

/** Ends a game's countdown when its deadline passes. */
export const expireTimer = internalMutation({
  args: { roomId: v.id("rooms"), kind: v.string(), deadline: v.number() },
  handler: async (ctx, { roomId, kind, deadline }): Promise<void> => {
    const room: RoomDoc | null = await ctx.db.get(roomId);
    if (!room) return;
    const game = roomGame(room);
    // The countdown was reset, restarted or stopped since this was scheduled.
    if (game.timers(room.state)[kind] !== deadline) return;
    // The scheduler can fire a hair early; run again at the deadline itself.
    if (Date.now() < deadline) {
      await ctx.scheduler.runAt(deadline, internal.rooms.expireTimer, { roomId, kind, deadline });
      return;
    }
    await runCommand(ctx, room, { role: "system" }, game.timeout(kind));
  },
});
