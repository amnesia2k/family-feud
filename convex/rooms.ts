import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { findGame, LEGACY_GAME_ID } from "../src/games/registry.ts";
import type { Ack } from "../src/platform/ack.ts";
import { internal } from "./_generated/api";
import { env, internalMutation, mutation, query } from "./_generated/server";
import { ErrorCode, fail } from "./model/errors";
import { loadGamePack } from "./model/packs";
import { getOwnedRoom, getRoom, roomGame, roomOnline, runCommand, type RoomDoc } from "./model/rooms";
import { newRoomCode } from "./model/tokens";
import { currentUser, ensureUser } from "./model/users";
import { actionIdArg, isValidActionId } from "./model/validators";
import { roomLook } from "./model/look";
import { hasExpired } from "../src/platform/deadline.ts";
import { eventForNewRoom } from "./model/events";
import { countEvent } from "./model/metrics";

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
    /** Add the game to one of the host's events. Without it the game gets an event of its own. */
    eventId: v.optional(v.id("events")),
    /** The browser's IANA time zone, to date a new event in the host's day. */
    timeZone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const host = await ensureUser(ctx);
    const game = findGame(args.gameId);
    if (!game) fail(ErrorCode.invalidInput, "No such game.");
    // Test games run only where the deployment opts in (dev), never in production.
    if (game.devOnly && env.PARTYDECK_DEV_GAMES !== "1") fail(ErrorCode.invalidInput, "No such game.");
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
    const eventId = await eventForNewRoom(ctx, host._id, game.name, { eventId: args.eventId, timeZone: args.timeZone, now });
    // The state carries its own room ID, which exists only after the insert.
    const roomId = await ctx.db.insert("rooms", {
      code,
      gameId: game.id,
      ownerId: host._id,
      eventId,
      ...(game.packs && args.packId ? { packId: args.packId } : {}),
      state: null,
      revision: 0,
      updatedAt: now,
    });
    const state = game.create({ roomId, code, settings: parsed.data, pack, now });
    await ctx.db.patch(roomId, { state, revision: game.revision(state) });
    await countEvent(ctx, `rooms.created.${game.id}`, now);
    return { roomId, code, eventId };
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
    // A room whose game this deployment doesn't run (a game removed, or an
    // older build pushed to dev) is left out, so one stray room can't break
    // the host's whole list.
    return rooms.flatMap(roomCard);
  },
});

/**
 * Every room the host has made, newest first, a page at a time (the My Rooms
 * page). Rooms whose game this deployment doesn't run are dropped from the
 * page, as in `mine`, so a page can come back a little short.
 */
export const page = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const host = await currentUser(ctx);
    if (host === null) return { page: [], isDone: true, continueCursor: "" };
    const result = await ctx.db
      .query("rooms")
      .withIndex("by_owner_and_updated", (q) => q.eq("ownerId", host._id))
      .order("desc")
      .paginate(paginationOpts);
    return { ...result, page: result.page.flatMap(roomCard) };
  },
});

/** One room as a card on the host's lists, or nothing if its game isn't registered. */
function roomCard(room: RoomDoc) {
  const game = findGame(room.gameId ?? LEGACY_GAME_ID);
  if (!game) return [];
  return [{ id: room._id, code: room.code, gameId: game.id, gameName: game.name, updatedAt: room.updatedAt, ...game.summary(room.state) }];
}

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
    if (!hasExpired(deadline, Date.now())) {
      await ctx.scheduler.runAt(deadline, internal.rooms.expireTimer, { roomId, kind, deadline });
      return;
    }
    await runCommand(ctx, room, { role: "system" }, game.timeout(kind));
  },
});
