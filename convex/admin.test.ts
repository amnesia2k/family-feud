import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { asHost, newBackend } from "./test.setup";

// The admin dashboard's functions: only listed admins get anything, and
// guests appear as counts only.

const ACTION = (n: number) => `action-${String(n).padStart(4, "0")}`;

describe("admin dashboard", () => {
  beforeEach(() => {
    vi.stubEnv("PARTYDECK_DEV_GAMES", "1");
    vi.stubEnv("PARTYDECK_ADMIN_CLERK_IDS", "someone-else, admin-1");
  });
  afterEach(() => vi.unstubAllEnvs());

  test("refuses anyone not on the admin list, and everyone when the list is unset", async () => {
    const t = newBackend();
    const now = Date.now();
    await expect(t.query(api.admin.live, { now })).rejects.toThrow(/Sign in/);
    await expect(asHost(t, "host-1").query(api.admin.live, { now })).rejects.toThrow(/Not found/);
    await expect(asHost(t, "host-1").mutation(api.admin.noteVisit, {})).rejects.toThrow(/Not found/);
    vi.stubEnv("PARTYDECK_ADMIN_CLERK_IDS", "");
    await expect(asHost(t, "admin-1").query(api.admin.visits, { now })).rejects.toThrow(/Not found/);
  });

  test("shows live rooms, growth and games as counts, and logs the visit", async () => {
    const t = newBackend();
    const host = asHost(t, "host-1");
    const admin = asHost(t, "admin-1");
    const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "quick-poll" });
    for (const name of ["Ada", "Bo"]) await t.mutation(api.participants.join, { code, name });
    const view = await host.query(api.rooms.hostRoom, { roomId });
    if (view.status !== "ok") throw new Error(view.status);
    const ask = { type: "ask", poll: { question: "Tea or coffee?", options: ["Tea", "Coffee"], seconds: 30 } };
    await host.mutation(api.rooms.command, { roomId, actionId: ACTION(1), stageId: view.view.stageId, command: ask });

    const now = Date.now();
    const live = await admin.query(api.admin.live, { now });
    expect(live).toMatchObject({ playing: 1, inLobby: 0, hosts: 1 });
    expect(live.rooms[0]).toMatchObject({ gameName: "Quick Poll", phase: "playing" });
    // No room code or guest names in what the admin page receives.
    expect(JSON.stringify(live)).not.toMatch(new RegExp(`${code}|Ada|Bo"`));

    const growth = await admin.query(api.admin.growth, { now, days: 7 });
    expect(growth.days).toHaveLength(7);
    expect(growth.counters["guests.joined"].at(-1)).toBe(2);
    expect(growth.counters["rooms.started.quick-poll"].at(-1)).toBe(1);
    expect(growth.hosts).toBe(1);

    const games = await admin.query(api.admin.games, { now });
    expect(games.games).toEqual([expect.objectContaining({ id: "quick-poll", rooms: 1, started: 1, finished: 0 })]);

    await admin.mutation(api.admin.noteVisit, {});
    await admin.mutation(api.admin.noteVisit, {});
    let visits = await admin.query(api.admin.visits, { now });
    // One row per person, however many times they came.
    expect(visits.admins).toEqual([expect.objectContaining({ clerkId: "admin-1", visits: 2, name: null })]);
    expect(visits.recent).toHaveLength(2);
    // Once the admin has an account row, the log names them.
    await t.withIdentity({ subject: "admin-1", tokenIdentifier: "https://clerk.test|admin-1", givenName: "Ada", familyName: "Admin", email: "ada@example.com" }).mutation(api.users.ensure, {});
    visits = await admin.query(api.admin.visits, { now });
    expect(visits.admins[0]).toMatchObject({ name: "Ada Admin", email: "ada@example.com" });

    // Visits older than 90 days are cleaned up.
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("adminVisits").collect()) await ctx.db.patch(row._id, { at: row.at - 91 * 24 * 60 * 60 * 1000 });
    });
    await t.mutation(internal.admin.pruneVisits, {});
    expect(await t.run(async (ctx) => (await ctx.db.query("adminVisits").collect()).length)).toBe(0);
  });
});
