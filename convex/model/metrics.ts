import type { MutationCtx } from "../_generated/server";

// Anonymous daily counters for the admin dashboard (docs/admin-plan.md).
// Call `countEvent` in the same mutation as the thing it counts, so the
// count can never drift from what happened.

/**
 * Shards per counter per day. 200 guests scanning the QR code in the same
 * minute would otherwise all write one document and retry on conflicts.
 */
const SHARDS = 8;

/** Everything the platform counts. Game-specific names add the game ID: `rooms.created.quiz-race`. */
export type MetricName =
  | "accounts.created"
  | "accounts.deleted"
  | "events.created"
  | "events.guestJoined"
  | "guests.joined"
  | "join.opened"
  | `rooms.created.${string}`
  | `rooms.started.${string}`
  | `rooms.finished.${string}`;

/** The UTC day a timestamp falls on, as YYYY-MM-DD. */
export function metricDay(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

/** Adds one to today's count of `name`. */
export async function countEvent(ctx: MutationCtx, name: MetricName, now = Date.now()): Promise<void> {
  const day = metricDay(now);
  const shard = Math.floor(Math.random() * SHARDS);
  const row = await ctx.db
    .query("metrics")
    .withIndex("by_name_day_shard", (q) => q.eq("name", name).eq("day", day).eq("shard", shard))
    .unique();
  if (row) await ctx.db.patch(row._id, { count: row.count + 1 });
  else await ctx.db.insert("metrics", { name, day, shard, count: 1 });
}

/** Every counter name the dashboard charts, for the given games. */
export function metricNames(gameIds: string[]): MetricName[] {
  const perGame = gameIds.flatMap((id) => [`rooms.created.${id}`, `rooms.started.${id}`, `rooms.finished.${id}`] as const);
  return ["accounts.created", "accounts.deleted", "join.opened", "guests.joined", ...perGame];
}

/** The `count` UTC days ending on `now`'s day, oldest first. */
export function metricDays(now: number, count: number): string[] {
  const DAY_MS = 24 * 60 * 60 * 1000;
  return Array.from({ length: count }, (_, i) => metricDay(now - (count - 1 - i) * DAY_MS));
}
