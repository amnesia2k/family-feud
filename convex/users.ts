import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import { deleteRoomChildren } from "./model/rooms";
import { countEvent } from "./model/metrics";
import { DEFAULT_LOOK, normalizeLook } from "../src/platform/look.ts";
import { lookValidator } from "./model/look";
import { currentUser, ensureUser, upsertUser, userByClerkId } from "./model/users";

/**
 * Documents one purge run deletes before handing over to the next run, so a
 * host with years of games never hits Convex's per-transaction write limit.
 */
const PURGE_BATCH = 200;

const profileArg = v.object({
  firstName: v.optional(v.string()),
  lastName: v.optional(v.string()),
  username: v.optional(v.string()),
  email: v.optional(v.string()),
  imageUrl: v.optional(v.string()),
});

/** The signed-in host's profile, or null when signed out or not created yet. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    if (user === null) return null;
    return {
      id: user._id,
      firstName: user.firstName ?? null,
      lastName: user.lastName ?? null,
      username: user.username ?? null,
      email: user.email ?? null,
      imageUrl: user.imageUrl ?? null,
      look: user.look ? normalizeLook(user.look) : DEFAULT_LOOK,
    };
  },
});

/** Save the host's fonts and palette; their rooms pick it up live. */
export const setLook = mutation({
  args: { look: lookValidator },
  handler: async (ctx, { look }) => {
    const user = await ensureUser(ctx);
    await ctx.db.patch(user._id, { look });
  },
});

/**
 * Create the signed-in host's row if Clerk's webhook has not delivered it yet.
 * The host pages call this once before rendering.
 */
export const ensure = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await ensureUser(ctx);
    return user._id;
  },
});

/** Clerk webhook: a host signed up or changed their profile. */
export const upsertFromClerk = internalMutation({
  args: { clerkId: v.string(), profile: profileArg },
  handler: async (ctx, { clerkId, profile }) => {
    await upsertUser(ctx, clerkId, profile);
  },
});

/**
 * Clerk webhook: a host deleted their account. Nobody can reach their packs
 * and games again, so they go too; keeping personal data no one can use is a
 * liability, not a feature.
 */
export const removeFromClerk = internalMutation({
  args: { clerkId: v.string() },
  handler: async (ctx, { clerkId }) => {
    const user = await userByClerkId(ctx, clerkId);
    if (user === null) return;
    await ctx.db.delete(user._id);
    await countEvent(ctx, "accounts.deleted");
    await ctx.scheduler.runAfter(0, internal.users.purgeOwnerData, { ownerId: user._id });
  },
});

/** Delete a removed host's packs, games and events, a batch at a time. */
export const purgeOwnerData = internalMutation({
  args: { ownerId: v.id("users") },
  handler: async (ctx, { ownerId }): Promise<void> => {
    const finished = await purgeBatch(ctx, ownerId, PURGE_BATCH);
    if (!finished) await ctx.scheduler.runAfter(0, internal.users.purgeOwnerData, { ownerId });
  },
});

/** Deletes up to `budget` documents; true once nothing of the owner's is left. */
async function purgeBatch(ctx: MutationCtx, ownerId: Id<"users">, budget: number): Promise<boolean> {
  const packs = await ctx.db
    .query("packs")
    .withIndex("by_owner_and_updated", (q) => q.eq("ownerId", ownerId))
    .take(budget);
  for (const pack of packs) await ctx.db.delete(pack._id);
  budget -= packs.length;

  while (budget > 0) {
    const room = await ctx.db
      .query("rooms")
      .withIndex("by_owner_and_updated", (q) => q.eq("ownerId", ownerId))
      .first();
    if (room === null) return await purgeEvents(ctx, ownerId, budget);
    const children = await deleteRoomChildren(ctx, room._id, budget);
    budget -= children.deleted;
    if (!children.finished) return false;
    await ctx.db.delete(room._id);
    budget -= 1;
  }
  return false;
}

/** Events go last, once their rooms are gone, each after its guests. True when none are left. */
async function purgeEvents(ctx: MutationCtx, ownerId: Id<"users">, budget: number): Promise<boolean> {
  const events = await ctx.db
    .query("events")
    .withIndex("by_owner_and_updated", (q) => q.eq("ownerId", ownerId))
    .take(budget + 1);
  for (const event of events) {
    const guests = await ctx.db
      .query("eventGuests")
      .withIndex("by_event_and_token", (q) => q.eq("eventId", event._id))
      .take(budget);
    for (const guest of guests) await ctx.db.delete(guest._id);
    budget -= guests.length;
    // Out of budget with guests maybe left: the next run carries on.
    if (budget <= 0) return false;
    await ctx.db.delete(event._id);
    budget -= 1;
    if (budget <= 0) return false;
  }
  return true;
}
