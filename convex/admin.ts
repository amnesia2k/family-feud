import { v } from "convex/values";
import { allGames, gameOf } from "../src/games/registry.ts";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";
import { requireAdmin } from "./model/auth";
import { metricDays, metricNames } from "./model/metrics";
import { roomOnline } from "./model/rooms";
import { userByClerkId } from "./model/users";

// The admin dashboard (docs/admin-plan.md). Every function here starts with
// requireAdmin: this, not the hidden page, is what keeps the numbers private.
// Read-only apart from the visit log. Guests appear as counts only: no room
// codes, names or tokens leave these functions.

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** A room counts as live if anything happened in it this recently. */
const LIVE_WINDOW_MS = 2 * 60 * MINUTE_MS;
/** Most live rooms listed; far above what the free tier will see at once. */
const LIVE_LIMIT = 200;
/** Recent games the Games panel looks at. Each read carries the game's state, so keep it small until Phase 3's daily rollups. */
const GAMES_SAMPLE = 200;
const GAMES_WINDOW_MS = 30 * DAY_MS;
/** Hosts are counted by reading rows until the daily rollups exist; past this the panel says "5,000+". */
const HOSTS_COUNT_CAP = 5000;
/** Latest visits listed one by one. */
const RECENT_VISITS = 6;
/** Visits are summed per admin over this window. */
const VISIT_WINDOW_MS = 30 * DAY_MS;
/** Most visit rows read for the summary; far above one person's month. */
const VISIT_SCAN = 500;
/** The log keeps visits this long, then the daily clean-up deletes them. */
const VISIT_KEEP_MS = 90 * DAY_MS;
const PRUNE_BATCH = 500;
const PACKS_SHOWN = 8;

/**
 * The client sends its clock, ticking each minute, so a query's "now" moves
 * even when no data does (Convex reruns a query only when its data changes).
 * Kept within a day of the server's clock so a wrong one can't widen a scan.
 */
const nowArg = v.number();
function trusted(now: number): number {
  const server = Date.now();
  return Math.min(Math.max(now, server - DAY_MS), server + DAY_MS);
}

/** Rooms in play right now, and the phones and TVs connected to them. */
export const live = query({
  args: { now: nowArg },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const now = trusted(args.now);
    const recent = await ctx.db
      .query("rooms")
      .withIndex("by_updated", (q) => q.gt("updatedAt", now - LIVE_WINDOW_MS))
      .order("desc")
      .take(LIVE_LIMIT);

    const rooms = [];
    const hosts = new Set<string>();
    for (const room of recent) {
      if (room.state === null) continue;
      const game = gameOf(room);
      const phase = game.summary(room.state).phase;
      if (phase === "finished") continue;
      const online = await roomOnline(ctx, room._id);
      const phones = [...online].filter((id) => id !== "display").length;
      hosts.add(room.ownerId);
      rooms.push({ gameName: game.name, phase, startedAt: room.startedAt ?? null, phones, tv: online.has("display"), lastActiveAt: room.updatedAt });
    }
    return {
      rooms,
      playing: rooms.filter((r) => r.phase === "playing").length,
      inLobby: rooms.filter((r) => r.phase === "lobby").length,
      phones: rooms.reduce((sum, r) => sum + r.phones, 0),
      tvs: rooms.filter((r) => r.tv).length,
      hosts: hosts.size,
    };
  },
});

/** Daily counters for the last 7 or 30 days, and the number of hosts. */
export const growth = query({
  args: { now: nowArg, days: v.union(v.literal(7), v.literal(30)) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const days = metricDays(trusted(args.now), args.days);
    const index = new Map(days.map((day, i) => [day, i]));
    const counters: Record<string, number[]> = {};
    for (const name of metricNames(allGames().map((g) => g.id))) {
      const series = new Array<number>(days.length).fill(0);
      const rows = await ctx.db
        .query("metrics")
        .withIndex("by_name_day_shard", (q) => q.eq("name", name).gte("day", days[0]))
        .collect();
      for (const row of rows) {
        const i = index.get(row.day);
        if (i !== undefined) series[i] += row.count;
      }
      counters[name] = series;
    }
    const hostRows = await ctx.db.query("users").take(HOSTS_COUNT_CAP + 1);
    return {
      days,
      counters,
      games: allGames().map((g) => ({ id: g.id, name: g.name })),
      hosts: Math.min(hostRows.length, HOSTS_COUNT_CAP),
      hostsCapped: hostRows.length > HOSTS_COUNT_CAP,
    };
  },
});

/** Per game over the recent sample: games made, started, finished, average length; and the packs played most. */
export const games = query({
  args: { now: nowArg },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const now = trusted(args.now);
    const rooms = await ctx.db
      .query("rooms")
      .withIndex("by_updated", (q) => q.gt("updatedAt", now - GAMES_WINDOW_MS))
      .order("desc")
      .take(GAMES_SAMPLE);

    const perGame = new Map<string, { name: string; rooms: number; started: number; finished: number; minutes: number[] }>();
    const packs = new Map<string, { name: string; gameName: string; rooms: number }>();
    for (const room of rooms) {
      const game = gameOf(room);
      const row = perGame.get(game.id) ?? { name: game.name, rooms: 0, started: 0, finished: 0, minutes: [] };
      row.rooms += 1;
      if (room.startedAt !== undefined) row.started += 1;
      if (room.endedAt !== undefined) {
        row.finished += 1;
        if (room.startedAt !== undefined) row.minutes.push((room.endedAt - room.startedAt) / MINUTE_MS);
      }
      perGame.set(game.id, row);

      if (room.packId === undefined || !game.packs) continue;
      const builtIn = game.packs.builtIn[room.packId];
      // A host's own pack is their content: the dashboard groups them, never names them.
      const key = builtIn ? room.packId : `own:${game.id}`;
      const name = builtIn ? game.packs.name(builtIn) : "Hosts' own packs";
      const pack = packs.get(key) ?? { name, gameName: game.name, rooms: 0 };
      pack.rooms += 1;
      packs.set(key, pack);
    }

    return {
      sampled: rooms.length,
      capped: rooms.length === GAMES_SAMPLE,
      games: [...perGame.entries()]
        .map(([id, g]) => ({ id, name: g.name, rooms: g.rooms, started: g.started, finished: g.finished, averageMinutes: average(g.minutes) }))
        .sort((a, b) => b.rooms - a.rooms),
      packs: [...packs.values()].sort((a, b) => b.rooms - a.rooms).slice(0, PACKS_SHOWN),
    };
  },
});

/**
 * Who opened the dashboard in the last 30 days: one row per person with
 * their visit count and last visit, so a stranger stands out, and the latest
 * few visits for a timeline. Names and emails come from the account rows.
 */
export const visits = query({
  args: { now: nowArg },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const now = trusted(args.now);
    const rows = await ctx.db
      .query("adminVisits")
      .withIndex("by_at", (q) => q.gt("at", now - VISIT_WINDOW_MS))
      .order("desc")
      .take(VISIT_SCAN);

    const people = new Map<string, { clerkId: string; visits: number; lastAt: number }>();
    for (const row of rows) {
      const person = people.get(row.clerkId) ?? { clerkId: row.clerkId, visits: 0, lastAt: row.at };
      person.visits += 1;
      people.set(row.clerkId, person);
    }
    const names = new Map<string, { name: string | null; email: string | null }>();
    for (const clerkId of people.keys()) {
      const user = await userByClerkId(ctx, clerkId);
      const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.username || null;
      names.set(clerkId, { name, email: user?.email ?? null });
    }
    return {
      admins: [...people.values()].map((p) => ({ ...p, ...names.get(p.clerkId)! })),
      recent: rows.slice(0, RECENT_VISITS).map((r) => ({ at: r.at, clerkId: r.clerkId, name: names.get(r.clerkId)?.name ?? null })),
      total: rows.length,
    };
  },
});

/** Deletes visits older than 90 days, so the log never grows without end. Run daily by convex/crons.ts. */
export const pruneVisits = internalMutation({
  args: { before: v.optional(v.number()) },
  handler: async (ctx, { before }): Promise<void> => {
    const cutoff = before ?? Date.now() - VISIT_KEEP_MS;
    const old = await ctx.db
      .query("adminVisits")
      .withIndex("by_at", (q) => q.lt("at", cutoff))
      .take(PRUNE_BATCH);
    for (const row of old) await ctx.db.delete(row._id);
    if (old.length === PRUNE_BATCH) await ctx.scheduler.runAfter(0, internal.admin.pruneVisits, { before: cutoff });
  },
});

/** Logs that an admin opened the dashboard. */
export const noteVisit = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const identity = await requireAdmin(ctx);
    await ctx.db.insert("adminVisits", { clerkId: identity.subject, at: Date.now() });
    return null;
  },
});

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}
