import { findGame, LEGACY_GAME_ID } from "../../src/games/registry.ts";
import { eventPoints, type ScoredGame } from "../../src/platform/event-scoring.ts";
import { rankScores } from "../../src/platform/leaderboard.ts";
import type { Doc, Id } from "../_generated/dataModel";
import type { RoomDoc } from "./rooms";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { ErrorCode, fail } from "./errors";
import { currentUser } from "./users";
import { newRoomCode, sha256Hex } from "./tokens";

export type EventDoc = Doc<"events">;
export type EventGuestDoc = Doc<"eventGuests">;
export type EventScreen = NonNullable<EventDoc["screen"]>;

/** Longest event name, so lists and the TV header never overflow. */
export const EVENT_NAME_MAX = 60;
/** Guests one event takes: a big wedding, with room to spare. */
export const EVENT_GUEST_MAX = 300;
/** Games one event's leaderboard reads. A long night is a dozen. */
const EVENT_GAMES_MAX = 60;
/** Phones read per game when matching places to guests (above every game's player limit). */
const ROOM_PHONES_MAX = 300;
/** Tries before giving up on finding an unused join code. */
const CODE_ATTEMPTS = 20;

/**
 * The event a new room joins: the host's own event when one is named,
 * otherwise a fresh one named after the game and today's date ("Survey
 * Says · 12 Dec"). Someone else's event reads as "not found".
 */
export async function eventForNewRoom(
  ctx: MutationCtx,
  ownerId: Id<"users">,
  gameName: string,
  opts: { eventId?: Id<"events">; timeZone?: string; now: number },
): Promise<Id<"events">> {
  if (opts.eventId) {
    const event = await ctx.db.get(opts.eventId);
    if (!event || event.ownerId !== ownerId) fail(ErrorCode.eventNotFound, "Event not found.");
    if (event.endedAt) fail(ErrorCode.invalidInput, "This event has ended. Reopen it to add games.");
    await ctx.db.patch(event._id, { updatedAt: opts.now });
    return event._id;
  }
  const name = `${gameName} · ${dayLabel(opts.now, opts.timeZone)}`.slice(0, EVENT_NAME_MAX);
  return ctx.db.insert("events", { ownerId, name, createdAt: opts.now, updatedAt: opts.now });
}

/**
 * A game set up for an Event Mode event joins the end of its lineup, waiting
 * in its lobby until the host puts it on ("Start event", "Next game").
 */
export async function addToLineup(ctx: MutationCtx, eventId: Id<"events">, roomId: Id<"rooms">): Promise<void> {
  const event = await ctx.db.get(eventId);
  if (!event?.code) return;
  const before = event.lineup ?? (await eventRooms(ctx, eventId)).map((r) => r._id).filter((id) => id !== roomId);
  await ctx.db.patch(eventId, { lineup: [...before, roomId] });
}

/**
 * The event's games in running order: the saved lineup, then any game of the
 * event it doesn't list (older events, which had no lineup), oldest first.
 */
export async function lineupRooms(ctx: QueryCtx, event: EventDoc): Promise<RoomDoc[]> {
  const rooms = await eventRooms(ctx, event._id);
  const byId = new Map(rooms.map((r) => [r._id as string, r]));
  const listed = (event.lineup ?? []).flatMap((id) => byId.get(id) ?? []);
  const listedIds = new Set(listed.map((r) => r._id as string));
  return [...listed, ...rooms.filter((r) => !listedIds.has(r._id))];
}

/** Whether a game has reached its end screen. */
export function isFinished(room: RoomDoc): boolean {
  return findGame(room.gameId ?? LEGACY_GAME_ID)?.summary(room.state).phase === "finished";
}

/** The game "Next game" moves to: the first one after the current that hasn't been played, or null at the end. */
export function nextInLineup(lineup: RoomDoc[], currentId: Id<"rooms"> | undefined): RoomDoc | null {
  const from = currentId ? lineup.findIndex((r) => r._id === currentId) + 1 : 0;
  return lineup.slice(from).find((r) => !isFinished(r)) ?? null;
}

/**
 * "12 Dec" in the host's time zone, so a game started at 00:30 in Lagos is
 * dated that day. The browser sends its zone; a missing or unknown zone
 * falls back to UTC rather than failing the room.
 */
export function dayLabel(now: number, timeZone?: string): string {
  const format = (tz: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: tz }).format(now);
  try {
    return format(timeZone ?? "UTC");
  } catch {
    return format("UTC");
  }
}

/**
 * A join code no room or event uses. Rooms and events share one code space
 * because a guest types either into the same box.
 */
export async function unusedJoinCode(ctx: QueryCtx): Promise<string> {
  for (let i = 0; i < CODE_ATTEMPTS; i++) {
    const code = newRoomCode();
    const room = await ctx.db
      .query("rooms")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    const event = room ? null : await eventByCode(ctx, code);
    if (!room && !event) return code;
  }
  fail(ErrorCode.roomCodesExhausted, "Couldn't find a free code. Try again.");
}

/** The Event Mode event with this join code, or null. */
export async function eventByCode(ctx: QueryCtx, code: string): Promise<EventDoc | null> {
  return ctx.db
    .query("events")
    .withIndex("by_code", (q) => q.eq("code", code.trim().toUpperCase()))
    .first();
}

/** An event the signed-in host owns, or null (wrong ID, someone else's, signed out). */
export async function ownedEvent(ctx: QueryCtx, rawId: string): Promise<EventDoc | null> {
  const id = ctx.db.normalizeId("events", rawId);
  const event = id ? await ctx.db.get(id) : null;
  if (!event) return null;
  const host = await currentUser(ctx);
  return host !== null && event.ownerId === host._id ? event : null;
}

/** Like ownedEvent, for mutations: a refusal instead of null. */
export async function requireOwnedEvent(ctx: QueryCtx, eventId: Id<"events">): Promise<EventDoc> {
  const event = await ownedEvent(ctx, eventId);
  if (!event?.code) fail(ErrorCode.eventNotFound, "Event not found.");
  return event;
}

/** The guest a token belongs to at this event, or null. */
export async function guestForToken(ctx: QueryCtx, eventId: Id<"events">, token: string | undefined): Promise<EventGuestDoc | null> {
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  return ctx.db
    .query("eventGuests")
    .withIndex("by_event_and_token", (q) => q.eq("eventId", eventId).eq("tokenHash", tokenHash))
    .unique();
}

/**
 * Every guest at an event, in the order they joined. The index orders by
 * token hash (random), so sort: tied guests on the board then list first
 * come, first served, and stay put between refreshes.
 */
export async function eventGuests(ctx: QueryCtx, eventId: Id<"events">): Promise<EventGuestDoc[]> {
  const guests = await ctx.db
    .query("eventGuests")
    .withIndex("by_event_and_token", (q) => q.eq("eventId", eventId))
    .take(EVENT_GUEST_MAX);
  return guests.sort((a, b) => a._creationTime - b._creationTime);
}

/** An event's games, oldest first. */
export async function eventRooms(ctx: QueryCtx, eventId: Id<"events">) {
  return ctx.db
    .query("rooms")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))
    .take(EVENT_GAMES_MAX);
}

export interface Standing {
  guestId: Id<"eventGuests">;
  name: string;
  avatar: string | null;
  points: number;
  rank: number;
}

/**
 * The event's leaderboard: every guest, most points first. Each finished
 * game hands out points by place (src/platform/event-scoring.ts); a place
 * belongs to the guests whose phones held it.
 */
export async function eventStandings(ctx: QueryCtx, eventId: Id<"events">, guests: EventGuestDoc[]): Promise<Standing[]> {
  const games: ScoredGame[] = [];
  for (const room of await eventRooms(ctx, eventId)) {
    const placings = findGame(room.gameId ?? LEGACY_GAME_ID)?.placings?.(room.state) ?? null;
    if (!placings) continue;
    const phones = await ctx.db
      .query("participants")
      .withIndex("by_room_and_token", (q) => q.eq("roomId", room._id))
      .take(ROOM_PHONES_MAX);
    const guestsById = new Map<string, string[]>();
    for (const phone of phones) {
      if (!phone.guestId) continue;
      for (const id of [phone._id as string, phone.seat]) {
        if (id) guestsById.set(id, [...(guestsById.get(id) ?? []), phone.guestId]);
      }
    }
    games.push({ placings, guestsFor: (id) => guestsById.get(id) ?? [] });
  }
  const totals = eventPoints(games);
  const byId = new Map(guests.map((g) => [g._id as string, g]));
  return rankScores(guests.map((g) => ({ id: g._id, score: totals.get(g._id) ?? 0 }))).map((r) => {
    const guest = byId.get(r.id)!;
    return { guestId: guest._id, name: guest.name, avatar: guest.avatar ?? null, points: r.score, rank: r.rank };
  });
}
