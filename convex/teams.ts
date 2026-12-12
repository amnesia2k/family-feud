import { v } from "convex/values";
import type { Ack } from "../src/platform/ack.ts";
import type { GameState, TeamId } from "../src/games/survey-says/types.ts";
import { mutation, query } from "./_generated/server";
import { ErrorCode, fail } from "./model/errors";
import { getRoom, getRoomByCode, roomGame, roomOnline, runCommand, teamForToken, type RoomDoc } from "./model/rooms";
import { newToken, sha256Hex } from "./model/tokens";
import { actionIdArg, isValidActionId, teamArg } from "./model/validators";
import { roomLook } from "./model/look";

/** Longest team name the join form accepts; the engine allows 30 and says why. */
const NAME_INPUT_MAX = 60;

/** What the join screen needs before a phone picks a team. */
export const joinInfo = query({
  args: { code: v.string(), token: v.optional(v.string()) },
  handler: async (ctx, { code, token }) => {
    const room = await getRoomByCode(ctx, code);
    if (!room) return null;
    // Survey Says' team seats; M3 step 3 replaces this file with generic participants.
    const s = room.state as GameState;
    const team = (t: TeamId) => ({ name: s.teams[t].name, claimed: s.teams[t].claimed, named: s.teams[t].named !== false, avatar: s.teams[t].avatar ?? null });
    return {
      roomId: room._id,
      code: s.code,
      yourTeam: await teamForToken(ctx, room._id, token),
      stage: s.stage,
      teams: { A: team("A"), B: team("B") },
      look: await roomLook(ctx, room),
    };
  },
});

/**
 * Take a team slot. With a `name` and no `team`, the phone takes the first
 * free slot and names it; without a `name`, it rejoins the given named team.
 * The whole claim is one transaction, so two phones racing for the last slot
 * get exactly one winner. Returns the phone's secret token once.
 */
export const claim = mutation({
  args: {
    code: v.string(),
    team: v.optional(teamArg),
    name: v.optional(v.string()),
    /** The team's picked look (platform/avatars.ts); the engine checks it. */
    avatar: v.optional(v.string()),
    token: v.optional(v.string()),
  },
  handler: async (ctx, { code, team, name, avatar, token }) => {
    const room = await getRoomByCode(ctx, code);
    if (!room) fail(ErrorCode.roomNotFound, "No game with that code.");
    if (team === undefined && name === undefined) fail(ErrorCode.invalidInput, "Enter your team name.");
    if (name !== undefined && name.length > NAME_INPUT_MAX) fail(ErrorCode.invalidInput, "That team name is too long.");

    // This phone already holds a slot here: keep it.
    const existing = await teamForToken(ctx, room._id, token);
    if (existing) return { ok: true as const, roomId: room._id, team: existing, token: token! };

    // Survey Says' team seats; M3 step 3 replaces this file with generic participants.
    const s = room.state as GameState;
    const candidates: TeamId[] = team ? [team] : (["A", "B"] as const).filter((t) => !s.teams[t].claimed);
    if (candidates.length === 0) return { ok: false as const, error: "This game already has two teams.", code: "full" };

    let last: Ack | null = null;
    for (const t of candidates) {
      const ack = await runCommand(ctx, room, { role: "system" }, { type: "claimTeam", team: t, name, avatar });
      if (ack.ok) {
        const raw = newToken();
        await replaceSession(ctx, room._id, t, await sha256Hex(raw));
        return { ok: true as const, roomId: room._id, team: t, token: raw };
      }
      last = ack;
      if (ack.code !== "taken" && ack.code !== "rejoin") break;
    }
    if (last?.code === "avatarTaken") return { ok: false as const, error: last.error, code: "avatarTaken" };
    if (last?.code === "taken") return { ok: false as const, error: "Both team slots were just taken. This game is full.", code: "full" };
    return { ok: false as const, error: last?.error ?? "Could not join.", code: last?.code ?? "invalid" };
  },
});

async function replaceSession(
  ctx: Parameters<typeof runCommand>[0],
  roomId: Parameters<typeof getRoom>[1],
  team: TeamId,
  tokenHash: string,
) {
  const old = await ctx.db
    .query("teamSessions")
    .withIndex("by_room_and_team", (q) => q.eq("roomId", roomId).eq("team", team))
    .collect();
  for (const s of old) await ctx.db.delete(s._id);
  await ctx.db.insert("teamSessions", { roomId, team, tokenHash, createdAt: Date.now() });
}

/**
 * A team phone's view of the game. `revoked` means this phone no longer holds
 * a slot (the host released it, or it never had one).
 */
export const view = query({
  args: { roomId: v.id("rooms"), token: v.string() },
  handler: async (ctx, { roomId, token }) => {
    const room = (await ctx.db.get(roomId)) as RoomDoc | null;
    if (!room) return { status: "notFound" as const };
    const team = await teamForToken(ctx, roomId, token);
    if (!team) return { status: "revoked" as const };
    return { status: "ok" as const, view: roomGame(room).playerView(room.state, await roomOnline(ctx, roomId), team), look: await roomLook(ctx, room) };
  },
});

/** A team phone changes its look. Only the phone holding the slot can. */
export const setAvatar = mutation({
  args: { roomId: v.id("rooms"), token: v.string(), avatar: v.string() },
  handler: async (ctx, { roomId, token, avatar }): Promise<Ack> => {
    const room = await getRoom(ctx, roomId);
    const team = await teamForToken(ctx, roomId, token);
    if (!team) return { ok: false, error: "This phone no longer holds a team slot.", code: "forbidden" };
    return runCommand(ctx, room, { role: "system" }, { type: "setAvatar", team, avatar });
  },
});

/** A team buzzes in. Only the phone holding the slot can. */
export const buzz = mutation({
  args: { roomId: v.id("rooms"), token: v.string(), actionId: actionIdArg, windowId: v.string() },
  handler: async (ctx, { roomId, token, actionId, windowId }): Promise<Ack> => {
    if (!isValidActionId(actionId)) fail(ErrorCode.invalidInput, "Malformed command.");
    const room = await getRoom(ctx, roomId);
    const team = await teamForToken(ctx, roomId, token);
    if (!team) return { ok: false, error: "This phone no longer holds a team slot.", code: "forbidden" };
    const ack = await runCommand(ctx, room, { role: "player", participantId: `team-${team}`, seat: team }, { type: "buzz", windowId }, { actionId: `t${team}:${actionId}` });
    return ack;
  },
});
