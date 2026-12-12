import { Presence } from "@convex-dev/presence";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import { ErrorCode, fail } from "./model/errors";

/**
 * Who is connected to each room. Heartbeats don't write per tick and don't
 * re-run queries; the component only wakes subscribers when someone joins or
 * leaves. Room views read it through model/rooms.roomPresence.
 */
export const presence = new Presence(components.presence);

/**
 * Presence user IDs: "display" for the TV, a seat ID for seat-game phones, a
 * participant ID for player-game phones. Checked for shape only (see below).
 */
const PRESENCE_ID = /^[A-Za-z0-9_-]{1,64}$/;

// The three functions below are the API `usePresence` expects.

export const heartbeat = mutation({
  args: { roomId: v.string(), userId: v.string(), sessionId: v.string(), interval: v.number() },
  handler: async (ctx, { roomId, userId, sessionId, interval }) => {
    // Presence only lights the "connected" dots on the host console, so it
    // trusts the device to say which seat it is. Anything that changes the
    // game checks the team token instead.
    if (!PRESENCE_ID.test(userId)) fail(ErrorCode.invalidInput, "Unknown presence user.");
    const id = ctx.db.normalizeId("rooms", roomId);
    if (!id || !(await ctx.db.get(id))) fail(ErrorCode.roomNotFound, "Room not found.");
    return await presence.heartbeat(ctx, roomId, userId, sessionId, interval);
  },
});

export const list = query({
  args: { roomToken: v.string() },
  handler: async (ctx, { roomToken }) => {
    return await presence.list(ctx, roomToken);
  },
});

export const disconnect = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    // Called from sendBeacon when a tab closes, so there is no auth to check.
    return await presence.disconnect(ctx, sessionToken);
  },
});
