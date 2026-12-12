import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import { asHost, newBackend } from "./test.setup";

// The M3 exit test: a second game runs in a room through the same platform
// functions as Survey Says (create, join, command, timers, views), with no
// game-specific Convex code.

const ACTION = (n: number) => `action-${String(n).padStart(4, "0")}`;

describe("quick poll on the platform", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv("PARTYDECK_DEV_GAMES", "1");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  test("is refused where the deployment hasn't opted in to test games", async () => {
    vi.stubEnv("PARTYDECK_DEV_GAMES", "");
    const host = asHost(newBackend());
    await expect(host.mutation(api.rooms.create, { gameId: "quick-poll" })).rejects.toThrow(/No such game/);
  });

  test("players join, vote before the deadline, and the server reveals the tally when time runs out", async () => {
    const t = newBackend();
    const host = asHost(t);
    const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "quick-poll" });

    const info = await t.query(api.participants.joinInfo, { code });
    expect(info).toMatchObject({ gameId: "quick-poll", mode: "players", open: true, seats: null });
    const ada = await t.mutation(api.participants.join, { code, name: "Ada", avatar: "fox" });
    const bo = await t.mutation(api.participants.join, { code, name: "Bo" });
    if (!ada.ok || !bo.ok) throw new Error("join failed");
    expect(ada.you.seat).toBeNull();
    expect(ada.you.presenceId).toBe(ada.you.participantId);

    const hostRoom = await host.query(api.rooms.hostRoom, { roomId });
    if (hostRoom.status !== "ok") throw new Error(hostRoom.status);
    const ack = await host.mutation(api.rooms.command, {
      roomId,
      actionId: ACTION(1),
      stageId: hostRoom.view.stageId,
      command: { type: "ask", poll: { question: "Tea or coffee?", options: ["Tea", "Coffee"], seconds: 10 } },
    });
    expect(ack.ok).toBe(true);

    expect((await t.mutation(api.participants.command, { roomId, token: ada.token, actionId: ACTION(2), command: { type: "vote", option: 1 } })).ok).toBe(true);
    // A command the game doesn't accept from a phone is refused before the engine.
    expect((await t.mutation(api.participants.command, { roomId, token: bo.token, actionId: ACTION(3), command: { type: "reveal" } })).code).toBe("invalid");

    // Mid-vote, the board and the other phone see only how many voted.
    const board = await t.query(api.rooms.displayRoom, { roomId });
    if (board.status !== "ok") throw new Error(board.status);
    expect(board.view).toMatchObject({ stage: "voting", votedCount: 1, tally: null });
    const boPhone = await t.query(api.participants.view, { roomId, token: bo.token });
    if (boPhone.status !== "ok") throw new Error(boPhone.status);
    expect(boPhone.view).toMatchObject({ tally: null, yourVote: null });

    vi.advanceTimersByTime(11_000);
    await t.finishInProgressScheduledFunctions();
    const after = await t.query(api.rooms.displayRoom, { roomId });
    if (after.status !== "ok") throw new Error(after.status);
    expect(after.view).toMatchObject({ stage: "revealed", tally: [0, 1], favourites: [1] });

    // The host's list shows the game's own summary.
    const [card] = await host.query(api.rooms.mine, {});
    expect(card).toMatchObject({ gameId: "quick-poll", gameName: "Quick Poll", phase: "playing", label: "Poll 1" });
    expect(card.scores[0]).toEqual({ name: "Ada", score: 1 });

    // The host removes a player: their phone stops working at once.
    expect((await host.mutation(api.participants.release, { roomId, participantId: bo.you.participantId })).ok).toBe(true);
    expect((await t.query(api.participants.view, { roomId, token: bo.token })).status).toBe("revoked");
  });
});
