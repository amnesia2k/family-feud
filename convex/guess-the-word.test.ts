import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { asHost, newBackend } from "./test.setup";

// Guess the Word through the platform's own functions (create, join, command,
// timers, views), with no game-specific Convex code: the room's plugin does it all.

const ACTION = (n: number) => `action-${String(n).padStart(4, "0")}`;
/** The turn's 30 seconds, plus a little so the clock has surely run out. */
const TURN_MS = 30_100;

describe("guess the word on the platform", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test("lists its starter packs and refuses a room without a pack", async () => {
    const host = asHost(newBackend());
    const packs = await host.query(api.packs.list, { gameId: "guess-the-word" });
    expect(packs.map((p) => p.id)).toEqual(["words-party", "words-naija"]);
    expect(packs.every((p) => p.builtIn && p.playable)).toBe(true);
    await expect(host.mutation(api.rooms.create, { gameId: "guess-the-word" })).rejects.toThrow();
    // A quiz pack isn't a word pack.
    await expect(host.mutation(api.rooms.create, { gameId: "guess-the-word", packId: "quiz-naija" })).rejects.toThrow();
  });

  test("only the clue giver's phone sees the word, and the clock ends the turn", async () => {
    const t = newBackend();
    const host = asHost(t);
    const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "guess-the-word", packId: "words-naija", settings: { seconds: 30, passes: null } });

    const joined = [];
    for (const name of ["Ada", "Bo", "Cy"]) {
      const r = await t.mutation(api.participants.join, { code, name });
      if (!r.ok) throw new Error("join failed");
      joined.push(r);
    }
    const [ada, bo, cy] = joined;

    const hostCommand = async (n: number, command: Record<string, unknown>) => {
      const room = await host.query(api.rooms.hostRoom, { roomId });
      if (room.status !== "ok") throw new Error(room.status);
      return host.mutation(api.rooms.command, { roomId, actionId: ACTION(n), stageId: room.view.stageId, command });
    };
    const phone = async (token: string) => {
      const v = await t.query(api.participants.view, { roomId: roomId as Id<"rooms">, token });
      if (v.status !== "ok") throw new Error(v.status);
      return v.view as { role: string | null; word: string | null; card: number; turnWords: unknown };
    };

    expect((await hostCommand(1, { type: "start" })).ok).toBe(true);
    // Ada joined first: team 1's clue giver. Cy is her teammate, Bo is on team 2.
    expect(await phone(ada.token)).toMatchObject({ role: "giver", word: null });
    expect((await t.mutation(api.participants.command, { roomId, token: bo.token, actionId: ACTION(2), command: { type: "go" } })).code).toBe("forbidden");
    expect((await t.mutation(api.participants.command, { roomId, token: ada.token, actionId: ACTION(3), command: { type: "go" } })).ok).toBe(true);

    const giver = await phone(ada.token);
    expect(giver.word).toEqual(expect.any(String));
    const word = giver.word ?? "";
    expect(await phone(cy.token)).toMatchObject({ role: "guesser", word: null });
    expect(await phone(bo.token)).toMatchObject({ role: "watcher", word: null });
    const board = await t.query(api.rooms.displayRoom, { roomId });
    const hostScreen = await host.query(api.rooms.hostRoom, { roomId });
    for (const view of [board, hostScreen, await t.query(api.participants.view, { roomId, token: cy.token })]) {
      expect(JSON.stringify(view)).not.toContain(word);
    }

    expect((await t.mutation(api.participants.command, { roomId, token: ada.token, actionId: ACTION(4), command: { type: "correct", card: giver.card } })).ok).toBe(true);
    // A second tap on the same card doesn't score again.
    expect((await t.mutation(api.participants.command, { roomId, token: ada.token, actionId: ACTION(5), command: { type: "correct", card: giver.card } })).code).toBe("stale");

    vi.advanceTimersByTime(TURN_MS);
    await t.finishInProgressScheduledFunctions();
    const after = await t.query(api.rooms.displayRoom, { roomId });
    if (after.status !== "ok") throw new Error(after.status);
    expect(after.view).toMatchObject({ stage: "review", turnCorrect: 1 });
    expect(JSON.stringify(after.view)).toContain(word);

    const [card] = await host.query(api.rooms.mine, {});
    expect(card).toMatchObject({ gameId: "guess-the-word", gameName: "Guess the Word", phase: "playing", label: "Turn 1 of 4", detail: "Party Words: Naija Mix" });
  });
});
