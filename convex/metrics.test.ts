import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { metricDay } from "./model/metrics";
import { asHost, newBackend } from "./test.setup";

// What the admin dashboard will read (docs/admin-plan.md): when each game
// started and ended, which pack it used, and the daily counters.

const ACTION = (n: number) => `action-${String(n).padStart(4, "0")}`;

/** The stage the host's screen is on, which every host command must name. */
async function stageOf(host: ReturnType<typeof asHost>, roomId: Id<"rooms">): Promise<number> {
  const room = await host.query(api.rooms.hostRoom, { roomId });
  if (room.status !== "ok") throw new Error(room.status);
  return room.view.stageId;
}

/** Today's total for a counter, across its shards. */
async function counted(t: ReturnType<typeof newBackend>, name: string): Promise<number> {
  const day = metricDay(Date.now());
  return t.run(async (ctx) => {
    const rows = await ctx.db.query("metrics").collect();
    return rows.filter((r) => r.name === name && r.day === day).reduce((sum, r) => sum + r.count, 0);
  });
}

async function roomRow(t: ReturnType<typeof newBackend>, roomId: Id<"rooms">) {
  return t.run(async (ctx) => (await ctx.db.get(roomId))!);
}

describe("admin metrics", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv("PARTYDECK_DEV_GAMES", "1");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  test("a game is stamped once when it leaves the lobby and once when it ends", async () => {
    const t = newBackend();
    const host = asHost(t);
    const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "quick-poll" });
    expect(await counted(t, "rooms.created.quick-poll")).toBe(1);

    // A guest joining doesn't start the game.
    expect((await t.mutation(api.participants.join, { code, name: "Ada" })).ok).toBe(true);
    let row = await roomRow(t, roomId);
    expect(row.startedAt).toBeUndefined();
    expect(row.packId).toBeUndefined();

    const ask = { type: "ask", poll: { question: "Tea or coffee?", options: ["Tea", "Coffee"], seconds: 10 } };
    expect((await host.mutation(api.rooms.command, { roomId, actionId: ACTION(1), stageId: await stageOf(host, roomId), command: ask })).ok).toBe(true);
    row = await roomRow(t, roomId);
    const startedAt = row.startedAt;
    expect(startedAt).toBeTypeOf("number");
    expect(row.endedAt).toBeUndefined();

    // Inside the 10-second vote, so the stage the host names is still current.
    vi.advanceTimersByTime(2_000);
    expect(await host.mutation(api.rooms.command, { roomId, actionId: ACTION(2), stageId: await stageOf(host, roomId), command: { type: "finish" } })).toMatchObject({ ok: true });
    row = await roomRow(t, roomId);
    expect(row.startedAt).toBe(startedAt);
    expect(row.endedAt).toBeGreaterThan(startedAt!);

    expect(await counted(t, "rooms.started.quick-poll")).toBe(1);
    expect(await counted(t, "rooms.finished.quick-poll")).toBe(1);
  });

  test("a game made from a pack remembers which one", async () => {
    const t = newBackend();
    const { roomId } = await asHost(t).mutation(api.rooms.create, { gameId: "quiz-race", packId: "quiz-naija" });
    expect((await roomRow(t, roomId)).packId).toBe("quiz-naija");
    expect(await counted(t, "rooms.created.quiz-race")).toBe(1);
  });

  test("guests, join pages and accounts are counted", async () => {
    const t = newBackend();
    const host = asHost(t);
    const { code } = await host.mutation(api.rooms.create, { gameId: "quick-poll" });
    expect(await counted(t, "accounts.created")).toBe(1);

    await t.mutation(api.metrics.joinOpened, { code: code.toLowerCase() });
    await t.mutation(api.metrics.joinOpened, { code: "ZZZZZ" });
    expect(await counted(t, "join.opened")).toBe(1);

    for (const name of ["Ada", "Bo", "Cy"]) await t.mutation(api.participants.join, { code, name });
    expect(await counted(t, "guests.joined")).toBe(3);

    await t.mutation(internal.users.removeFromClerk, { clerkId: "host-1" });
    expect(await counted(t, "accounts.deleted")).toBe(1);
  });
});
