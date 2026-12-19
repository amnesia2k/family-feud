import { v } from "convex/values";
import type { Ack } from "../src/platform/ack.ts";
import type { AnyGamePlugin, OnlineSet } from "../src/platform/game-plugin.ts";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { ErrorCode, fail } from "./model/errors";
import { countEvent } from "./model/metrics";
import { roomLook } from "./model/look";
import { guestForToken } from "./model/events";
import { participantForToken, playerCount, removeSeatHolders, type Participant } from "./model/participants";
import { getOwnedRoom, getRoom, getRoomByCode, roomGame, roomOnline, runCommand, type RoomDoc } from "./model/rooms";
import { newToken, sha256Hex } from "./model/tokens";
import { actionIdArg, isValidActionId } from "./model/validators";

// Phones in a room, for every game. One join flow: a guest scans the QR or
// types the room code, then either claims a team seat (seat games) or joins
// as a player (player games), as the room's game plugin says. Nothing here
// names a game.

/** Longest name the join form accepts; games may allow less and say why. */
const NAME_INPUT_MAX = 60;
/** Longest player name in player games. */
const PLAYER_NAME_MAX = 30;

/** The phone as the client needs it: who it is and how it shows in presence. */
function you(p: Participant | null) {
  return p && { participantId: p.participantId, seat: p.seat, presenceId: p.presenceId };
}

/** What the join screen needs before a phone picks a seat or a name. */
export const joinInfo = query({
  args: { code: v.string(), token: v.optional(v.string()) },
  handler: async (ctx, { code, token }) => {
    const room = await getRoomByCode(ctx, code);
    if (!room) return null;
    const game = roomGame(room);
    const rules = game.join;
    return {
      roomId: room._id,
      code: room.code,
      gameId: game.id,
      gameName: game.name,
      mode: rules.mode,
      /** Whether a phone may join as something new now (name a team, become a player). */
      open: rules.open(room.state),
      /** Seat games only: the seats and who holds them. */
      seats: rules.mode === "seats" ? rules.seats(room.state) : null,
      you: you(await participantForToken(ctx, room._id, token)),
      /** Set when the game is part of an Event Mode event: new phones join the event first. */
      eventCode: await eventCodeOf(ctx, room),
      look: await roomLook(ctx, room),
    };
  },
});

/** The join code of the Event Mode event a room belongs to, or null. */
async function eventCodeOf(ctx: QueryCtx, room: RoomDoc): Promise<string | null> {
  const event = room.eventId ? await ctx.db.get(room.eventId) : null;
  return event?.code ?? null;
}

/**
 * Join a room. Seat games: with a `name` and no `seat`, the phone takes the
 * first free seat and names the team; with a `seat` and no name, it rejoins
 * that named team. Player games: the phone becomes a player with `name`.
 * One transaction, so two phones racing for the last seat get exactly one
 * winner. Returns the phone's secret token once. A guest of the room's
 * Event Mode event sends their event token and keeps it: the game's row
 * stores the same hash and points at the guest, for the event leaderboard.
 */
export const join = mutation({
  args: {
    code: v.string(),
    name: v.optional(v.string()),
    seat: v.optional(v.string()),
    /** The picked avatar (platform/avatars.ts); the game's engine checks it. */
    avatar: v.optional(v.string()),
    token: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const room = await getRoomByCode(ctx, args.code);
    if (!room) fail(ErrorCode.roomNotFound, "No game with that code.");
    if (args.name !== undefined && args.name.length > NAME_INPUT_MAX) fail(ErrorCode.invalidInput, "That name is too long.");

    // This phone already has a place here: keep it.
    const existing = await participantForToken(ctx, room._id, args.token);
    if (existing) return { ok: true as const, roomId: room._id, token: args.token!, you: you(existing)! };

    const guest = room.eventId ? await guestForToken(ctx, room.eventId, args.token) : null;
    const as: Phone = guest ? { token: args.token!, guestId: guest._id } : { token: newToken() };
    const game = roomGame(room);
    return game.join.mode === "seats" ? joinSeat(ctx, room, game, args, as) : joinPlayer(ctx, room, game, args, as);
  },
});

type JoinArgs = { name?: string; seat?: string; avatar?: string };
/** The token the new participant row gets, and the event guest it is, if any. */
type Phone = { token: string; guestId?: Id<"eventGuests"> };

async function joinSeat(ctx: MutationCtx, room: RoomDoc, game: AnyGamePlugin, { name, seat, avatar }: JoinArgs, { token, guestId }: Phone) {
  const rules = game.join;
  if (rules.mode !== "seats") throw new Error("joinSeat on a player game");
  if (seat === undefined && name === undefined) fail(ErrorCode.invalidInput, "Enter your team name.");
  const seats = rules.seats(room.state);
  if (seat !== undefined && !seats.some((s) => s.id === seat)) fail(ErrorCode.invalidInput, "No such team.");
  const candidates = seat !== undefined ? [seat] : seats.filter((s) => !s.claimed).map((s) => s.id);
  if (candidates.length === 0) return { ok: false as const, error: "This game already has all its teams.", code: "full" };

  let last: Ack | null = null;
  for (const id of candidates) {
    const ack = await runCommand(ctx, room, { role: "system" }, rules.claim(id, name, avatar));
    if (ack.ok) {
      await removeSeatHolders(ctx, room._id, id);
      const after = await getRoom(ctx, room._id);
      const info = rules.seats(after.state).find((s) => s.id === id);
      const participantId = await ctx.db.insert("participants", {
        roomId: room._id,
        tokenHash: await sha256Hex(token),
        name: info?.name ?? name ?? "",
        avatar: info?.avatar ?? undefined,
        seat: id,
        ...(guestId ? { guestId } : {}),
        createdAt: Date.now(),
      });
      await countEvent(ctx, "guests.joined");
      return { ok: true as const, roomId: room._id, token, you: { participantId, seat: id, presenceId: id } };
    }
    last = ack;
    // Someone took this seat a moment ago, or it needs a rejoin: try the next.
    if (ack.code !== "taken" && ack.code !== "rejoin") break;
  }
  if (last?.code === "taken") return { ok: false as const, error: "All the team seats were just taken. This game is full.", code: "full" };
  return { ok: false as const, error: last?.error ?? "Could not join.", code: last?.code ?? "invalid" };
}

async function joinPlayer(ctx: MutationCtx, room: RoomDoc, game: AnyGamePlugin, { name, avatar }: JoinArgs, { token, guestId }: Phone) {
  const rules = game.join;
  if (rules.mode !== "players") throw new Error("joinPlayer on a seat game");
  const trimmed = (name ?? "").trim();
  if (!trimmed) fail(ErrorCode.invalidInput, "Enter your name.");
  if (trimmed.length > PLAYER_NAME_MAX) return { ok: false as const, error: `Keep your name to ${PLAYER_NAME_MAX} characters.`, code: "invalid" };
  if (!rules.open(room.state)) return { ok: false as const, error: "This game isn't taking new players right now.", code: "closed" };
  if ((await playerCount(ctx, room._id, rules.maxPlayers)) >= rules.maxPlayers) {
    return { ok: false as const, error: "This game is full.", code: "full" };
  }

  const participantId = await ctx.db.insert("participants", {
    roomId: room._id,
    tokenHash: await sha256Hex(token),
    name: trimmed,
    avatar,
    ...(guestId ? { guestId } : {}),
    createdAt: Date.now(),
  });
  const ack = await runCommand(ctx, room, { role: "system" }, rules.join(participantId, trimmed, avatar));
  if (!ack.ok) {
    await ctx.db.delete(participantId);
    return { ok: false as const, error: ack.error ?? "Could not join.", code: ack.code ?? "invalid" };
  }
  await countEvent(ctx, "guests.joined");
  return { ok: true as const, roomId: room._id, token, you: { participantId: participantId as string, seat: null, presenceId: participantId as string } };
}

/**
 * A phone's view of the game. `revoked` means this phone no longer has a
 * place (the host released it, or it never had one).
 */
export const view = query({
  args: { roomId: v.id("rooms"), token: v.string() },
  handler: async (ctx, { roomId, token }) => {
    const room = await ctx.db.get(roomId);
    if (!room) return { status: "notFound" as const };
    const me = await participantForToken(ctx, roomId, token);
    if (!me) return { status: "revoked" as const };
    const online: OnlineSet = await roomOnline(ctx, roomId);
    return { status: "ok" as const, gameId: roomGame(room).id, you: you(me)!, view: roomGame(room).playerView(room.state, online, me), look: await roomLook(ctx, room) };
  },
});

/** A phone sends a game command (a buzz, an answer, a vote). Only a phone with a place may. */
export const command = mutation({
  args: { roomId: v.id("rooms"), token: v.string(), actionId: actionIdArg, command: v.any() },
  handler: async (ctx, { roomId, token, actionId, command }): Promise<Ack> => {
    if (!isValidActionId(actionId)) fail(ErrorCode.invalidInput, "Malformed command.");
    const room = await getRoom(ctx, roomId);
    const me = await participantForToken(ctx, roomId, token);
    if (!me) return { ok: false, error: "This phone is no longer in the game.", code: "forbidden" };
    const parsed = roomGame(room).playerCommand.safeParse(command);
    if (!parsed.success) return { ok: false, error: "Unknown or invalid command.", code: "invalid" };
    const actor = { role: "player" as const, participantId: me.participantId, seat: me.seat };
    return runCommand(ctx, room, actor, parsed.data, { actionId: `p:${me.presenceId}:${actionId}` });
  },
});

/** A phone changes its avatar. */
export const setAvatar = mutation({
  args: { roomId: v.id("rooms"), token: v.string(), avatar: v.string() },
  handler: async (ctx, { roomId, token, avatar }): Promise<Ack> => {
    const room = await getRoom(ctx, roomId);
    const me = await participantForToken(ctx, roomId, token);
    if (!me) return { ok: false, error: "This phone is no longer in the game.", code: "forbidden" };
    const ack = await runCommand(ctx, room, { role: "system" }, roomGame(room).setAvatar(me, avatar));
    const id = ctx.db.normalizeId("participants", me.participantId);
    if (ack.ok && id) await ctx.db.patch(id, { avatar });
    return ack;
  },
});

/**
 * The host frees a phone's place (lost or swapped phone, or a player who
 * left). That phone's token stops working at once. Seat games pass `seat`;
 * player games pass `participantId`.
 */
export const release = mutation({
  args: { roomId: v.id("rooms"), seat: v.optional(v.string()), participantId: v.optional(v.string()) },
  handler: async (ctx, { roomId, seat, participantId }): Promise<Ack> => {
    const { room } = await getOwnedRoom(ctx, roomId);
    const rules = roomGame(room).join;
    if (rules.mode === "seats") {
      if (seat === undefined || !rules.seats(room.state).some((s) => s.id === seat)) fail(ErrorCode.invalidInput, "No such team.");
      const ack = await runCommand(ctx, room, { role: "system" }, rules.release(seat));
      if (ack.ok) await removeSeatHolders(ctx, roomId, seat);
      return ack;
    }
    const id = participantId ? ctx.db.normalizeId("participants", participantId) : null;
    const row = id ? await ctx.db.get(id) : null;
    if (!row || row.roomId !== roomId) fail(ErrorCode.invalidInput, "No such player.");
    const ack = await runCommand(ctx, room, { role: "system" }, rules.leave(row._id));
    if (ack.ok) await ctx.db.delete(row._id as Id<"participants">);
    return ack;
  },
});
