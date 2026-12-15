import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { PublicView } from "../src/games/survey-says/views.ts";
import { STARTER_PACK_ID } from "../src/games/survey-says/starter-pack.ts";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { sha256Hex } from "./model/tokens";
import { asHost, newBackend } from "./test.setup";

const ACTION = (n: number) => `action-${String(n).padStart(4, "0")}`;

type Host = ReturnType<typeof asHost>;

/** The full game state, as the room's host sees it. */
async function stateOf(host: Host, roomId: Id<"rooms">) {
  const r = await host.query(api.rooms.hostRoom, { roomId });
  if (r.status !== "ok") throw new Error(`host view: ${r.status}`);
  return r.view.state;
}

async function roomWithTwoTeams() {
  const t = newBackend();
  const host = asHost(t);
  const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID });
  const a = await t.mutation(api.participants.join, { code, name: "Lions" });
  const b = await t.mutation(api.participants.join, { code, name: "Tigers" });
  if (!a.ok || !b.ok) throw new Error("claim failed");
  return { t, host, roomId, code, a, b };
}

describe("rooms", () => {
  test("creating a game needs a signed-in host", async () => {
    const t = newBackend();
    await expect(t.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID })).rejects.toThrow(/Sign in/);
  });

  test("rooms are created through the game registry, and the host's list shows each game's summary", async () => {
    const t = newBackend();
    const host = asHost(t);
    await expect(host.mutation(api.rooms.create, { gameId: "no-such-game" })).rejects.toThrow(/No such game/);
    await expect(host.mutation(api.rooms.create, { gameId: "survey-says" })).rejects.toThrow(/Pick a question pack/);
    await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID, settings: { prize: "Cake" } });
    const [room] = await host.query(api.rooms.mine, {});
    expect(room).toMatchObject({ gameId: "survey-says", gameName: "Survey Says", phase: "lobby", label: "Waiting for teams" });
    expect(room.scores).toHaveLength(2);
  });

  test("a room from a game this deployment doesn't run is left out of the host's list instead of breaking it", async () => {
    const t = newBackend();
    const host = asHost(t);
    const { roomId } = await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID });
    // Same owner, newer, but its game isn't registered (removed, or an older build pushed to dev).
    await t.run(async (ctx) => {
      const room = (await ctx.db.get(roomId))!;
      await ctx.db.insert("rooms", { code: "GONE1", gameId: "retired-game", ownerId: room.ownerId, eventId: room.eventId, state: null, revision: 0, updatedAt: room.updatedAt + 1 });
    });
    const rooms = await host.query(api.rooms.mine, {});
    expect(rooms.map((r) => r.id)).toEqual([roomId]);
  });

  test("only the room's host sees the host view", async () => {
    const { t, host, roomId } = await roomWithTwoTeams();
    expect(await host.query(api.rooms.hostRoom, { roomId })).toMatchObject({ status: "ok" });
    expect(await asHost(t, "someone-else").query(api.rooms.hostRoom, { roomId })).toEqual({ status: "forbidden" });
    expect(await t.query(api.rooms.hostRoom, { roomId })).toEqual({ status: "signedOut" });
    expect(await host.query(api.rooms.hostRoom, { roomId: "not-a-room" })).toEqual({ status: "notFound" });
    // Host-only commands check the owner too, not just the view.
    await expect(
      asHost(t, "someone-else").mutation(api.rooms.command, { roomId, actionId: ACTION(1), stageId: 1, command: { type: "start" } }),
    ).rejects.toThrow(/Only this game's host/);
  });

  test("the board and team phones never see unrevealed answers", async () => {
    const { t, host, roomId, a } = await roomWithTwoTeams();
    const start = await stateOf(host, roomId);
    await host.mutation(api.rooms.command, { roomId, actionId: ACTION(1), stageId: start.stageId, command: { type: "start" } });

    const secret = (await stateOf(host, roomId)).pack.main[0].answers[0].label;
    expect(secret).toBeTruthy();

    const board = await t.query(api.rooms.displayRoom, { roomId });
    const phone = await t.query(api.participants.view, { roomId, token: a.token });
    const views: (PublicView | null)[] = [board.status === "ok" ? board.view : null, phone.status === "ok" ? phone.view : null];
    for (const view of views) {
      expect(view).not.toBeNull();
      expect(JSON.stringify(view)).not.toContain(secret);
      expect(view!.round!.tiles.every((tile) => !tile.revealed && tile.label === undefined)).toBe(true);
    }
  });
});

describe("teams", () => {
  test("two phones fill the slots and a third is turned away", async () => {
    const { t, code, a, b } = await roomWithTwoTeams();
    expect([a.you.seat, b.you.seat]).toEqual(["A", "B"]);
    const third = await t.mutation(api.participants.join, { code, name: "Bears" });
    expect(third).toMatchObject({ ok: false, code: "full" });
  });

  test("a phone that already holds a slot keeps it", async () => {
    const { t, code, a } = await roomWithTwoTeams();
    const again = await t.mutation(api.participants.join, { code, name: "Whatever", token: a.token });
    expect(again).toMatchObject({ ok: true, token: a.token, you: { seat: "A" } });
  });

  test("a phone that joined before participants existed keeps working until its seat is released", async () => {
    const t = newBackend();
    const host = asHost(t);
    const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID });
    const fresh = await t.mutation(api.participants.join, { code, name: "Lions" });
    if (!fresh.ok) throw new Error("claim failed");
    // Swap the new row for a pre-M3 teamSessions row holding the same token.
    const legacyToken = "legacy-token-legacy-token-legacy-token";
    await t.run(async (ctx) => {
      const rows = await ctx.db.query("participants").collect();
      for (const r of rows) await ctx.db.delete(r._id);
      await ctx.db.insert("teamSessions", { roomId, team: "A", tokenHash: await sha256Hex(legacyToken), createdAt: 0 });
    });
    expect(await t.query(api.participants.view, { roomId, token: legacyToken })).toMatchObject({ status: "ok", you: { seat: "A" } });
    await host.mutation(api.participants.release, { roomId, seat: "A" });
    expect(await t.query(api.participants.view, { roomId, token: legacyToken })).toEqual({ status: "revoked" });
  });

  test("releasing a slot revokes that phone at once", async () => {
    const { t, host, roomId, a } = await roomWithTwoTeams();
    await host.mutation(api.participants.release, { roomId, seat: "A" });
    expect(await t.query(api.participants.view, { roomId, token: a.token })).toEqual({ status: "revoked" });
  });

  test("a retried buzz with the same action ID is applied once", async () => {
    const { t, host, roomId, a } = await roomWithTwoTeams();
    let s = (await stateOf(host, roomId));
    await host.mutation(api.rooms.command, { roomId, actionId: ACTION(1), stageId: s.stageId, command: { type: "start" } });
    s = (await stateOf(host, roomId));
    await host.mutation(api.rooms.command, { roomId, actionId: ACTION(2), stageId: s.stageId, command: { type: "openBuzzers" } });
    s = (await stateOf(host, roomId));
    const windowId = s.round!.faceoff.windowId;

    const first = await t.mutation(api.participants.command, { roomId, token: a.token, actionId: ACTION(3), command: { type: "buzz", windowId: windowId } });
    const retry = await t.mutation(api.participants.command, { roomId, token: a.token, actionId: ACTION(3), command: { type: "buzz", windowId: windowId } });
    expect(first.ok).toBe(true);
    expect(retry).toMatchObject({ ok: true, revision: first.revision, duplicateAction: true });
  });

  test("a team picks an avatar on joining, changes it, and can't take the other team's", async () => {
    const t = newBackend();
    const host = asHost(t);
    const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID });
    const a = await t.mutation(api.participants.join, { code, name: "Lions", avatar: "lion" });
    if (!a.ok) throw new Error("claim failed");
    expect(await t.mutation(api.participants.join, { code, name: "Copycats", avatar: "lion" })).toMatchObject({ ok: false, code: "avatarTaken" });

    expect(await t.mutation(api.participants.setAvatar, { roomId, token: a.token, avatar: "rocket" })).toMatchObject({ ok: true });
    const info = await t.query(api.participants.joinInfo, { code });
    expect(info?.seats?.find((s) => s.id === "A")?.avatar).toBe("rocket");
    expect(await t.mutation(api.participants.setAvatar, { roomId, token: "not-a-real-token", avatar: "fox" })).toMatchObject({ ok: false, code: "forbidden" });
  });

  test("a stolen-looking token can't buzz", async () => {
    const { t, roomId } = await roomWithTwoTeams();
    const ack = await t.mutation(api.participants.command, { roomId, token: "not-a-real-token", actionId: ACTION(9), command: { type: "buzz", windowId: "w" } });
    expect(ack).toMatchObject({ ok: false, code: "forbidden" });
  });
});

describe("answer clock", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test("expires on the server at its deadline, and a reset cancels it", async () => {
    const { t, host, roomId } = await roomWithTwoTeams();
    const command = async (n: number, cmd: object) => {
      const s = await stateOf(host, roomId);
      return host.mutation(api.rooms.command, { roomId, actionId: ACTION(n), stageId: s.stageId, command: cmd });
    };
    await command(1, { type: "start" });

    // Started then reset: the scheduled expiry must do nothing.
    await command(2, { type: "clockStart", seconds: 5 });
    await command(3, { type: "clockReset" });
    vi.advanceTimersByTime(6_000);
    await t.finishInProgressScheduledFunctions();
    expect((await stateOf(host, roomId)).clock).toMatchObject({ deadline: null, expired: false });

    // Started and left to run: it expires.
    await command(4, { type: "clockStart", seconds: 5 });
    vi.advanceTimersByTime(6_000);
    await t.finishInProgressScheduledFunctions();
    expect((await stateOf(host, roomId)).clock).toMatchObject({ deadline: null, expired: true });
  });
});

describe("events", () => {
  test("a game started on its own gets an event named after the game and the host's day", async () => {
    const t = newBackend();
    const host = asHost(t);
    // 23:30 UTC on 11 Dec is already 12 Dec in Lagos (UTC+1).
    vi.useFakeTimers({ toFake: ["Date"], now: Date.UTC(2026, 11, 11, 23, 30) });
    try {
      const { eventId } = await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID, timeZone: "Africa/Lagos" });
      const event = await t.run((ctx) => ctx.db.get(eventId));
      expect(event?.name).toBe("Survey Says · 12 Dec");
      // An unknown zone falls back to UTC instead of failing the game.
      const second = await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID, timeZone: "Not/AZone" });
      expect((await t.run((ctx) => ctx.db.get(second.eventId)))?.name).toBe("Survey Says · 11 Dec");
    } finally {
      vi.useRealTimers();
    }
  });

  test("a game can join the host's own event, never someone else's", async () => {
    const t = newBackend();
    const host = asHost(t, "host-1");
    const other = asHost(t, "host-2");
    const first = await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID });
    const second = await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID, eventId: first.eventId });
    expect(second.eventId).toBe(first.eventId);
    const rooms = await t.run((ctx) => ctx.db.query("rooms").withIndex("by_event", (q) => q.eq("eventId", first.eventId)).collect());
    expect(rooms).toHaveLength(2);
    await expect(other.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID, eventId: first.eventId })).rejects.toThrow("Event not found");
  });
});

describe("my rooms", () => {
  test("pages through every room the host made, newest first", async () => {
    const t = newBackend();
    const host = asHost(t);
    const made: string[] = [];
    for (let i = 0; i < 5; i++) made.push((await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID })).roomId);
    const first = await host.query(api.rooms.page, { paginationOpts: { numItems: 3, cursor: null } });
    expect(first.page.map((r) => r.id)).toEqual(made.slice(-3).reverse());
    const rest = await host.query(api.rooms.page, { paginationOpts: { numItems: 3, cursor: first.continueCursor } });
    expect(rest.page.map((r) => r.id)).toEqual(made.slice(0, 2).reverse());
    expect(rest.isDone).toBe(true);
  });
});
