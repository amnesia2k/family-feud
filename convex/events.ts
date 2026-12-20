import { v } from "convex/values";
import { findGame, LEGACY_GAME_ID } from "../src/games/registry.ts";
import { isAvatarId } from "../src/platform/avatars.ts";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { ErrorCode, fail } from "./model/errors";
import {
  EVENT_GUEST_MAX,
  EVENT_NAME_MAX,
  eventByCode,
  eventGuests,
  eventRooms,
  eventStandings,
  guestForToken,
  isFinished,
  lineupRooms,
  nextInLineup,
  ownedEvent,
  requireOwnedEvent,
  unusedJoinCode,
  type EventDoc,
} from "./model/events";
import { roomLook } from "./model/look";
import { deleteRoomChildren, type RoomDoc } from "./model/rooms";
import { countEvent } from "./model/metrics";
import { newToken, sha256Hex } from "./model/tokens";
import { currentUser, ensureUser } from "./model/users";

// Event Mode (docs/m5-m6-plan.md): one code for the whole night. Guests join
// the event once, their phones follow whichever game is on, and every
// finished game adds to one leaderboard on the TV. Games themselves still
// run through rooms.ts and participants.ts; this file only ties them together.

/** Longest guest name: fits a leaderboard row on a phone. */
const GUEST_NAME_MAX = 30;
/** Events listed on the host's Events page. */
const MY_EVENTS = 50;
/** Rows of the leaderboard a phone or the TV shows. */
const BOARD_ROWS = 10;

const screenArg = v.union(v.literal("welcome"), v.literal("game"), v.literal("break"), v.literal("results"));

/** The host starts an Event Mode event. */
export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const host = await ensureUser(ctx);
    const name = args.name.trim();
    if (!name) fail(ErrorCode.invalidInput, "Give the event a name.");
    if (name.length > EVENT_NAME_MAX) fail(ErrorCode.invalidInput, `Keep the name to ${EVENT_NAME_MAX} characters.`);
    const now = Date.now();
    const code = await unusedJoinCode(ctx);
    const eventId = await ctx.db.insert("events", { ownerId: host._id, name, code, screen: "welcome", createdAt: now, updatedAt: now });
    await countEvent(ctx, "events.created", now);
    return { eventId, code };
  },
});

/** The host's Event Mode events, newest first. Plain per-game events (no code) are left out. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const host = await currentUser(ctx);
    if (host === null) return [];
    const events = await ctx.db
      .query("events")
      .withIndex("by_owner_and_updated", (q) => q.eq("ownerId", host._id))
      .order("desc")
      .take(MY_EVENTS * 4);
    return events
      .filter((e) => e.code)
      .slice(0, MY_EVENTS)
      .map((e) => ({ id: e._id, name: e.name, code: e.code!, screen: e.screen ?? "welcome", ended: !!e.endedAt, updatedAt: e.updatedAt }));
  },
});

/** Everything the host's event page shows. A wrong link gets a status, not an error. */
export const hostEvent = query({
  args: { eventId: v.string() },
  handler: async (ctx, { eventId }) => {
    if (!(await ctx.auth.getUserIdentity())) return { status: "signedOut" as const };
    const event = await ownedEvent(ctx, eventId);
    if (!event?.code) return { status: "notFound" as const };
    const guests = await eventGuests(ctx, event._id);
    const lineup = await lineupRooms(ctx, event);
    const next = nextInLineup(lineup, event.currentRoomId);
    const games = lineup.flatMap((room) => {
      const game = findGame(room.gameId ?? LEGACY_GAME_ID);
      if (!game) return [];
      const status = room._id === event.currentRoomId ? ("current" as const) : isFinished(room) ? ("played" as const) : ("upcoming" as const);
      return [{ id: room._id, code: room.code, gameId: game.id, gameName: game.name, status, next: room._id === next?._id, scored: !!game.placings, ...game.summary(room.state) }];
    });
    return {
      status: "ok" as const,
      event: eventCard(event),
      games,
      standings: await eventStandings(ctx, event._id, guests),
      guestCap: EVENT_GUEST_MAX,
      look: await roomLook(ctx, event),
    };
  },
});

/** The event bar on a game's console: where the night is, and what "Next game" leads to. */
export const bar = query({
  args: { eventId: v.string() },
  handler: async (ctx, { eventId }) => {
    const event = await ownedEvent(ctx, eventId);
    if (!event?.code) return null;
    const lineup = await lineupRooms(ctx, event);
    const at = lineup.findIndex((r) => r._id === event.currentRoomId);
    const next = nextInLineup(lineup, event.currentRoomId);
    return { event: eventCard(event), position: at + 1, total: lineup.length, current: at >= 0 ? lineupCard(lineup[at]) : null, next: next ? lineupCard(next) : null };
  },
});

/** Start the night: the first game of the lineup goes on the TV and every guest's phone moves to it. */
export const start = mutation({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    const event = await requireOpenEvent(ctx, eventId);
    const first = nextInLineup(await lineupRooms(ctx, event), undefined);
    if (!first) fail(ErrorCode.invalidInput, "Add a game to the lineup first.");
    const now = Date.now();
    await ctx.db.patch(event._id, { startedAt: event.startedAt ?? now, currentRoomId: first._id, screen: "game", updatedAt: now });
    return { roomId: first._id };
  },
});

/** "Next game": the next unplayed game of the lineup goes on. */
export const next = mutation({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    const event = await requireOpenEvent(ctx, eventId);
    const following = nextInLineup(await lineupRooms(ctx, event), event.currentRoomId);
    if (!following) fail(ErrorCode.invalidInput, "That was the last game. Show the results or add another game.");
    const now = Date.now();
    await ctx.db.patch(event._id, { startedAt: event.startedAt ?? now, currentRoomId: following._id, screen: "game", updatedAt: now });
    return { roomId: following._id };
  },
});

/** "Play this one next": moves a game straight after the one on now. */
export const playNext = mutation({
  args: { eventId: v.id("events"), roomId: v.id("rooms") },
  handler: async (ctx, { eventId, roomId }) => {
    const event = await requireOwnedEvent(ctx, eventId);
    const ids = (await lineupRooms(ctx, event)).map((r) => r._id);
    if (!ids.includes(roomId)) fail(ErrorCode.roomNotFound, "That game isn't part of this event.");
    if (roomId === event.currentRoomId) return;
    const rest = ids.filter((id) => id !== roomId);
    const at = event.currentRoomId ? rest.indexOf(event.currentRoomId) + 1 : 0;
    await ctx.db.patch(event._id, { lineup: [...rest.slice(0, at), roomId, ...rest.slice(at)], updatedAt: Date.now() });
  },
});

/** Move a game one place earlier (-1) or later (1) in the lineup. */
export const move = mutation({
  args: { eventId: v.id("events"), roomId: v.id("rooms"), by: v.union(v.literal(-1), v.literal(1)) },
  handler: async (ctx, { eventId, roomId, by }) => {
    const event = await requireOwnedEvent(ctx, eventId);
    const ids = (await lineupRooms(ctx, event)).map((r) => r._id);
    const at = ids.indexOf(roomId);
    if (at < 0) fail(ErrorCode.roomNotFound, "That game isn't part of this event.");
    const to = at + by;
    if (to < 0 || to >= ids.length) return;
    [ids[at], ids[to]] = [ids[to], ids[at]];
    await ctx.db.patch(event._id, { lineup: ids, updatedAt: Date.now() });
  },
});

/** Phones and records a removed game can have: its lobby only, so a small budget always finishes. */
const REMOVE_BUDGET = 400;

/** Take a game out of the lineup. Only one that hasn't started: a played game's places count on the board. */
export const removeGame = mutation({
  args: { eventId: v.id("events"), roomId: v.id("rooms") },
  handler: async (ctx, { eventId, roomId }) => {
    const event = await requireOwnedEvent(ctx, eventId);
    const room = await ctx.db.get(roomId);
    if (!room || room.eventId !== event._id) fail(ErrorCode.roomNotFound, "That game isn't part of this event.");
    if (room._id === event.currentRoomId) fail(ErrorCode.invalidInput, "That game is on now. Move on to another first.");
    if (findGame(room.gameId ?? LEGACY_GAME_ID)?.summary(room.state).phase !== "lobby") fail(ErrorCode.invalidInput, "That game has been played, so it stays on the board.");
    const ids = (await lineupRooms(ctx, event)).map((r) => r._id).filter((id) => id !== roomId);
    await deleteRoomChildren(ctx, roomId, REMOVE_BUDGET);
    await ctx.db.delete(roomId);
    await ctx.db.patch(event._id, { lineup: ids, updatedAt: Date.now() });
  },
});

/** The host picks what the TV shows. "game" shows a game of this event's (the current one by default). */
export const setScreen = mutation({
  args: { eventId: v.id("events"), screen: screenArg, roomId: v.optional(v.id("rooms")) },
  handler: async (ctx, { eventId, screen, roomId }) => {
    const event = await requireOwnedEvent(ctx, eventId);
    if (event.endedAt && screen !== "results") fail(ErrorCode.invalidInput, "This event has ended. Reopen it first.");
    const patch: Partial<EventDoc> = { screen, updatedAt: Date.now() };
    if (roomId) {
      const room = await ctx.db.get(roomId);
      if (!room || room.eventId !== event._id) fail(ErrorCode.roomNotFound, "That game isn't part of this event.");
      patch.currentRoomId = roomId;
    }
    if (screen === "game" && !(roomId ?? event.currentRoomId)) fail(ErrorCode.invalidInput, "Start a game first.");
    await ctx.db.patch(event._id, patch);
  },
});

/**
 * The host ends the event: the TV shows the final results, and no new guests
 * or games can join. Games already running carry on to their end.
 */
export const end = mutation({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    const event = await requireOwnedEvent(ctx, eventId);
    if (event.endedAt) return;
    const now = Date.now();
    await ctx.db.patch(event._id, { endedAt: now, screen: "results", updatedAt: now });
  },
});

/** The host reopens an ended event (ended by mistake, or the party went on). */
export const reopen = mutation({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    const event = await requireOwnedEvent(ctx, eventId);
    await ctx.db.patch(event._id, { endedAt: undefined, screen: "break", updatedAt: Date.now() });
  },
});

/** The host renames the event. */
export const rename = mutation({
  args: { eventId: v.id("events"), name: v.string() },
  handler: async (ctx, args) => {
    const event = await requireOwnedEvent(ctx, args.eventId);
    const name = args.name.trim();
    if (!name || name.length > EVENT_NAME_MAX) fail(ErrorCode.invalidInput, `Use 1 to ${EVENT_NAME_MAX} characters.`);
    await ctx.db.patch(event._id, { name, updatedAt: Date.now() });
  },
});

/**
 * The host removes a guest (a prank name, someone who left). Their phone
 * stops working for the event at once; places they already won stay off the
 * board because the board only counts current guests.
 */
export const removeGuest = mutation({
  args: { eventId: v.id("events"), guestId: v.id("eventGuests") },
  handler: async (ctx, { eventId, guestId }) => {
    const event = await requireOwnedEvent(ctx, eventId);
    const guest = await ctx.db.get(guestId);
    if (!guest || guest.eventId !== event._id) fail(ErrorCode.invalidInput, "No such guest.");
    await ctx.db.delete(guestId);
  },
});

/** Whether a code is an Event Mode event, for the join page. Public: it says no more than the TV does. */
export const lookup = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const event = await eventByCode(ctx, code);
    if (!event) return null;
    return { eventId: event._id, name: event.name, code: event.code!, ended: !!event.endedAt, look: await roomLook(ctx, event) };
  },
});

/** A guest joins the event with a name and avatar. Returns the phone's secret token once. */
export const join = mutation({
  args: { code: v.string(), name: v.string(), avatar: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const event = await eventByCode(ctx, args.code);
    if (!event) fail(ErrorCode.eventNotFound, "No event with that code.");
    if (event.endedAt) return { ok: false as const, error: "This event has ended.", code: "closed" };
    const name = args.name.trim();
    if (!name) fail(ErrorCode.invalidInput, "Enter your name.");
    if (name.length > GUEST_NAME_MAX) fail(ErrorCode.invalidInput, `Keep your name to ${GUEST_NAME_MAX} characters.`);
    if (args.avatar !== undefined && !isAvatarId(args.avatar)) fail(ErrorCode.invalidInput, "Pick one of the avatars.");
    const guests = await eventGuests(ctx, event._id);
    if (guests.length >= EVENT_GUEST_MAX) return { ok: false as const, error: "This event is full.", code: "full" };
    if (guests.some((g) => g.name.toLowerCase() === name.toLowerCase())) {
      return { ok: false as const, error: "Someone already has that name. Add an initial.", code: "taken" };
    }
    const token = newToken();
    const guestId = await ctx.db.insert("eventGuests", {
      eventId: event._id,
      tokenHash: await sha256Hex(token),
      name,
      ...(args.avatar ? { avatar: args.avatar } : {}),
      createdAt: Date.now(),
    });
    await countEvent(ctx, "events.guestJoined");
    return { ok: true as const, eventId: event._id, guestId, token };
  },
});

/**
 * A guest's phone: the event, what is on now, and their place on the board.
 * `revoked` means this phone isn't a guest (removed, or never joined).
 */
export const guest = query({
  args: { code: v.string(), token: v.string() },
  handler: async (ctx, { code, token }) => {
    const event = await eventByCode(ctx, code);
    if (!event) return { status: "notFound" as const };
    const me = await guestForToken(ctx, event._id, token);
    if (!me) return { status: "revoked" as const };
    const guests = await eventGuests(ctx, event._id);
    const standings = await eventStandings(ctx, event._id, guests);
    return {
      status: "ok" as const,
      event: eventCard(event),
      you: standings.find((s) => s.guestId === me._id) ?? { guestId: me._id, name: me.name, avatar: me.avatar ?? null, points: 0, rank: guests.length },
      current: await currentGame(ctx, event),
      board: standings.slice(0, BOARD_ROWS),
      guestCount: guests.length,
      look: await roomLook(ctx, event),
    };
  },
});

/** The event's TV. Public, like a room's board: it shows names and points, nothing secret. */
export const display = query({
  args: { eventId: v.string() },
  handler: async (ctx, { eventId }) => {
    const id = ctx.db.normalizeId("events", eventId);
    const event = id ? await ctx.db.get(id) : null;
    if (!event?.code) return { status: "notFound" as const };
    const guests = await eventGuests(ctx, event._id);
    const standings = await eventStandings(ctx, event._id, guests);
    return {
      status: "ok" as const,
      event: eventCard(event),
      current: await currentGame(ctx, event),
      board: standings.slice(0, BOARD_ROWS),
      guests: guests.slice(-BOARD_ROWS * 3).map((g) => ({ name: g.name, avatar: g.avatar ?? null })),
      guestCount: guests.length,
      gamesPlayed: (await eventRooms(ctx, event._id)).filter(isFinished).length,
      /** Tonight's games in order, for the welcome screen. */
      lineup: (await lineupRooms(ctx, event)).map((r) => lineupCard(r).gameName),
      look: await roomLook(ctx, event),
    };
  },
});

/** The owner's Event Mode event, still running (not ended). */
async function requireOpenEvent(ctx: QueryCtx, eventId: Id<"events">): Promise<EventDoc> {
  const event = await requireOwnedEvent(ctx, eventId);
  if (event.endedAt) fail(ErrorCode.invalidInput, "This event has ended. Reopen it first.");
  return event;
}

function lineupCard(room: RoomDoc) {
  return { roomId: room._id, code: room.code, gameName: findGame(room.gameId ?? LEGACY_GAME_ID)?.name ?? "Game" };
}

function eventCard(event: EventDoc) {
  return {
    id: event._id,
    name: event.name,
    code: event.code!,
    screen: event.screen ?? ("welcome" as const),
    currentRoomId: event.currentRoomId ?? null,
    // Older events never pressed Start: one with a game on counts as started.
    started: !!event.startedAt || !!event.currentRoomId,
    ended: !!event.endedAt,
  };
}

/** The game on now, as phones need it to join, or null. */
async function currentGame(ctx: QueryCtx, event: EventDoc) {
  const room = event.currentRoomId ? await ctx.db.get(event.currentRoomId) : null;
  const game = room ? findGame(room.gameId ?? LEGACY_GAME_ID) : null;
  if (!room || !game) return null;
  return {
    roomId: room._id as Id<"rooms">,
    code: room.code,
    gameId: game.id,
    gameName: game.name,
    mode: game.join.mode,
    open: game.join.open(room.state),
    phase: game.summary(room.state).phase,
  };
}
