import { cronJobs } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

/** Command results are kept this long: far beyond any client's retry window. */
const ACTION_TTL_MS = 24 * 60 * 60 * 1000;
/** Rows deleted per run, to stay well inside one mutation's limits. */
const PRUNE_BATCH = 500;

export const pruneActions = internalMutation({
  args: { before: v.optional(v.number()) },
  handler: async (ctx, { before }): Promise<void> => {
    const cutoff = before ?? Date.now() - ACTION_TTL_MS;
    const old = await ctx.db
      .query("actions")
      .withIndex("by_created", (q) => q.lt("createdAt", cutoff))
      .take(PRUNE_BATCH);
    for (const row of old) await ctx.db.delete(row._id);
    // More left: keep going in a fresh transaction.
    if (old.length === PRUNE_BATCH) await ctx.scheduler.runAfter(0, internal.crons.pruneActions, { before: cutoff });
  },
});

const crons = cronJobs();
crons.daily("prune command results", { hourUTC: 3, minuteUTC: 0 }, internal.crons.pruneActions, {});
// Deletes pictures no pack or recent room uses, so the image host's free tier never fills up (see convex/media.ts).
crons.hourly("collect unused pictures", { minuteUTC: 17 }, internal.media.collect, {});
// The admin visit log keeps 90 days (convex/admin.ts).
crons.daily("prune admin visits", { hourUTC: 3, minuteUTC: 10 }, internal.admin.pruneVisits, {});
export default crons;
