import { v } from "convex/values";
import { z } from "zod";
import { createGame } from "../src/games/survey-says/engine.ts";
import { isPlayable } from "../src/games/survey-says/pack.ts";
import { hostCommandSchema, type Ack } from "../src/games/survey-says/protocol.ts";
import { DEFAULT_RULES, gameRulesSchema, packFitsRules } from "../src/games/survey-says/rules.ts";
import { hostView, publicView } from "../src/games/survey-says/views.ts";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";
import { ErrorCode, fail } from "./model/errors";
import { loadPack } from "./model/packs";
import { getOwnedRoom, getRoom, roomPresence, runCommand, timerDeadline, type RoomDoc } from "./model/rooms";
import { newRoomCode } from "./model/tokens";
import { currentUser, ensureUser } from "./model/users";
import { actionIdArg, isValidActionId, teamArg } from "./model/validators";
import { roomLook } from "./model/look";

/** Tries before giving up on finding an unused room code. */
const CODE_ATTEMPTS = 20;
/** How many recent games the host home page lists. */
const RECENT_ROOMS = 20;

const teamName = z.string().trim().min(1, "Name both teams.").max(30);
const createInput = z.object({
  packId: z.string().min(1),
  teamNames: z.tuple([teamName, teamName]).optional(),
  prize: z.string().trim().max(80).default(""),
  rules: gameRulesSchema.optional(),
});

/** Start a new game from one of the host's packs (or the built-in one). */
export const create = mutation({
  args: {
    packId: v.string(),
    teamNames: v.optional(v.array(v.string())),
    prize: v.optional(v.string()),
    rules: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const host = await ensureUser(ctx);
    const parsed = createInput.safeParse(args);
    if (!parsed.success) fail(ErrorCode.invalidInput, parsed.error.issues[0]?.message ?? "Invalid game settings.");
    const input = parsed.data;
    if (input.teamNames && input.teamNames[0].toLowerCase() === input.teamNames[1].toLowerCase()) {
      fail(ErrorCode.invalidInput, "Give the teams different names.");
    }

    const pack = await loadPack(ctx, host._id, input.packId);
    if (!isPlayable(pack)) fail(ErrorCode.invalidInput, "That pack has validation errors. Fix them in the editor first.");
    const rules = input.rules ?? DEFAULT_RULES;
    const misfit = packFitsRules(pack.main.length, rules);
    if (misfit) fail(ErrorCode.invalidInput, misfit);

    const code = await unusedCode(ctx);
    const now = Date.now();
    // The state carries its own room ID, which exists only after the insert.
    const roomId = await ctx.db.insert("rooms", { code, ownerId: host._id, state: null, revision: 0, updatedAt: now });
    const state = createGame({ roomId, code, pack, teamNames: input.teamNames, prize: input.prize, rules, now });
    await ctx.db.patch(roomId, { state, revision: state.revision });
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
    return rooms.map((doc) => {
      const s = (doc as RoomDoc).state;
      return {
        id: doc._id,
        code: s.code,
        stage: s.stage,
        teams: [s.teams.A.name, s.teams.B.name] as [string, string],
        scores: [s.teams.A.score, s.teams.B.score] as [number, number],
        packName: s.pack.name,
        updatedAt: doc.updatedAt,
      };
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
    const room = roomId ? ((await ctx.db.get(roomId)) as RoomDoc | null) : null;
    if (!room) return { status: "notFound" as const };
    const host = await currentUser(ctx);
    if (host === null || room.ownerId !== host._id) return { status: "forbidden" as const };
    return { status: "ok" as const, view: hostView(room.state, await roomPresence(ctx, room._id)), look: await roomLook(ctx, room) };
  },
});

/** The TV board. Public: it never contains unrevealed answers. */
export const displayRoom = query({
  args: { roomId: v.string() },
  handler: async (ctx, { roomId: raw }) => {
    const roomId = ctx.db.normalizeId("rooms", raw);
    const room = roomId ? ((await ctx.db.get(roomId)) as RoomDoc | null) : null;
    if (!room) return { status: "notFound" as const };
    return { status: "ok" as const, view: publicView(room.state, await roomPresence(ctx, room._id)), look: await roomLook(ctx, room) };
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
    const parsed = hostCommandSchema.safeParse(command);
    if (!parsed.success) return { ok: false, error: "Unknown or invalid command.", code: "invalid" };
    const ack = await runCommand(ctx, room, { role: "host" }, parsed.data, { actionId: `h:${actionId}`, stageId });
    return ack;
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

/** Margin before retrying an expiry that ran a hair before its deadline. */
const EXPIRY_RETRY_MS = 50;

/** Ends the answer clock or a Fast Money turn when its deadline passes. */
export const expireTimer = internalMutation({
  args: { roomId: v.id("rooms"), kind: v.union(v.literal("clock"), v.literal("fastMoney")), deadline: v.number() },
  handler: async (ctx, { roomId, kind, deadline }): Promise<void> => {
    const room = (await ctx.db.get(roomId)) as RoomDoc | null;
    // The clock was reset, restarted or stopped since this was scheduled.
    if (!room || timerDeadline(room.state, kind) !== deadline) return;
    const ack = await runCommand(ctx, room, { role: "system" }, { type: kind === "clock" ? "clockTimeout" : "fmTimeout" });
    if (!ack.ok && ack.code === "clock") {
      await ctx.scheduler.runAfter(EXPIRY_RETRY_MS, internal.rooms.expireTimer, { roomId, kind, deadline });
    }
  },
});
