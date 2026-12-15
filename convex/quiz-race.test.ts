import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import { asHost, newBackend } from "./test.setup";

// Quiz Race through the platform's own functions (create, join, command,
// timers, views), with no game-specific Convex code: the room's plugin does it all.

const ACTION = (n: number) => `action-${String(n).padStart(4, "0")}`;
/** Read time (READ_SECONDS), plus a little so the answer lands after the options open. */
const READ_MS = 3_100;
const ANSWER_MS = 10_000;

describe("quiz race on the platform", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test("lists its starter packs and refuses a room without a pack", async () => {
    const host = asHost(newBackend());
    const packs = await host.query(api.packs.list, { gameId: "quiz-race" });
    expect(packs.map((p) => p.id)).toEqual(["quiz-general", "quiz-naija"]);
    expect(packs.every((p) => p.builtIn && p.playable)).toBe(true);
    await expect(host.mutation(api.rooms.create, { gameId: "quiz-race" })).rejects.toThrow(/Pick a question pack/);
    // A Survey Says pack isn't a quiz pack.
    await expect(host.mutation(api.rooms.create, { gameId: "quiz-race", packId: "starter-house-party" })).rejects.toThrow();
  });

  test("players race a question, the clock closes it, and only then does the room see the answer", async () => {
    const t = newBackend();
    const host = asHost(t);
    const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "quiz-race", packId: "quiz-naija", settings: { seconds: 10 } });

    const ada = await t.mutation(api.participants.join, { code, name: "Ada", avatar: "fox" });
    const bo = await t.mutation(api.participants.join, { code, name: "Bo" });
    if (!ada.ok || !bo.ok) throw new Error("join failed");

    const lobby = await host.query(api.rooms.hostRoom, { roomId });
    if (lobby.status !== "ok") throw new Error(lobby.status);
    expect((await host.mutation(api.rooms.command, { roomId, actionId: ACTION(1), stageId: lobby.view.stageId, command: { type: "start" } })).ok).toBe(true);

    // Too early: the question is still being read.
    expect((await t.mutation(api.participants.command, { roomId, token: ada.token, actionId: ACTION(2), command: { type: "answer", choice: 1 } })).code).toBe("early");
    vi.advanceTimersByTime(READ_MS);
    // Abuja is option 1 of the Naija pack's first question.
    expect((await t.mutation(api.participants.command, { roomId, token: ada.token, actionId: ACTION(3), command: { type: "answer", choice: 1 } })).ok).toBe(true);

    // While it's open the board and the other phone see only how many answered.
    const board = await t.query(api.rooms.displayRoom, { roomId });
    if (board.status !== "ok") throw new Error(board.status);
    expect(board.view).toMatchObject({ stage: "question", answeredCount: 1, correct: null, counts: null });
    const boPhone = await t.query(api.participants.view, { roomId, token: bo.token });
    if (boPhone.status !== "ok") throw new Error(boPhone.status);
    expect(boPhone.view).toMatchObject({ correct: null, yourAnswer: null, yourResult: null });

    vi.advanceTimersByTime(ANSWER_MS);
    await t.finishInProgressScheduledFunctions();
    const after = await t.query(api.rooms.displayRoom, { roomId });
    if (after.status !== "ok") throw new Error(after.status);
    expect(after.view).toMatchObject({ stage: "reveal", correct: [1], counts: [0, 1, 0, 0] });
    expect(after.view.players[0]).toMatchObject({ name: "Ada", rank: 1 });

    const [card] = await host.query(api.rooms.mine, {});
    expect(card).toMatchObject({ gameId: "quiz-race", gameName: "Quiz Race", phase: "playing", label: "Question 1 of 14", detail: "Party Quiz: Naija Mix" });
  });

  test("the next question opens on its own clock and takes answers", async () => {
    const t = newBackend();
    const host = asHost(t);
    const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "quiz-race", packId: "quiz-naija", settings: { seconds: 10 } });
    const ada = await t.mutation(api.participants.join, { code, name: "Ada" });
    const bo = await t.mutation(api.participants.join, { code, name: "Bo" });
    if (!ada.ok || !bo.ok) throw new Error("join failed");

    const hostCommand = async (n: number, type: string) => {
      const room = await host.query(api.rooms.hostRoom, { roomId });
      if (room.status !== "ok") throw new Error(room.status);
      return host.mutation(api.rooms.command, { roomId, actionId: ACTION(n), stageId: room.view.stageId, command: { type } });
    };
    expect((await hostCommand(1, "start")).ok).toBe(true);
    // Nobody answers question 1: the clock closes it.
    vi.advanceTimersByTime(READ_MS + ANSWER_MS);
    await t.finishInProgressScheduledFunctions();
    expect((await hostCommand(2, "next")).ok).toBe(true); // standings
    expect((await hostCommand(3, "next")).ok).toBe(true); // question 2

    vi.advanceTimersByTime(READ_MS);
    await t.finishInProgressScheduledFunctions();
    const open = await host.query(api.rooms.hostRoom, { roomId });
    if (open.status !== "ok") throw new Error(open.status);
    expect(open.view).toMatchObject({ stage: "question", number: 2 });
    const [choice] = (open.view as { answerKey: number[] }).answerKey;
    expect(await t.mutation(api.participants.command, { roomId, token: ada.token, actionId: ACTION(4), command: { type: "answer", choice } })).toMatchObject({ ok: true });
  });

  test("with 2-Step Join and friendly names, a phone gets a party name and plays only after tapping the TV's pattern", async () => {
    const t = newBackend();
    const host = asHost(t);
    const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "quiz-race", packId: "quiz-general", settings: { twoStep: true, friendlyNames: true, mode: "teams", teams: 3 } });
    const ada = await t.mutation(api.participants.join, { code, name: "Not A Nice Name" });
    if (!ada.ok) throw new Error("join failed");

    const waiting = await t.query(api.participants.view, { roomId, token: ada.token });
    if (waiting.status !== "ok") throw new Error(waiting.status);
    expect(waiting.view).toMatchObject({ pending: true, you: null });
    expect(JSON.stringify(waiting.view)).not.toContain("pattern");

    const board = await t.query(api.rooms.displayRoom, { roomId });
    if (board.status !== "ok") throw new Error(board.status);
    const pattern = (board.view as { pattern: number[] }).pattern;
    expect(board.view).toMatchObject({ pendingCount: 1, players: [] });

    const send = (n: number, p: number[]) => t.mutation(api.participants.command, { roomId, token: ada.token, actionId: ACTION(n), command: { type: "verify", pattern: p } });
    expect((await send(1, pattern.map((n) => (n + 1) % 4))).code).toBe("wrong");
    expect((await send(2, pattern)).ok).toBe(true);

    const phone = await t.query(api.participants.view, { roomId, token: ada.token });
    if (phone.status !== "ok") throw new Error(phone.status);
    expect(phone.view).toMatchObject({ pending: false, you: { team: 1 } });
    expect((phone.view as { you: { name: string } }).you.name).not.toBe("Not A Nice Name");
  });
});

describe("pictures", () => {
  test("without image keys the server says so, and only a signed-in host may ask to upload", async () => {
    const t = newBackend();
    expect(await t.query(api.media.config, {})).toBeNull();
    await expect(t.action(api.media.signUpload, {})).rejects.toThrow(/Sign in/);
    await expect(asHost(t).action(api.media.signUpload, {})).rejects.toThrow(/aren't set up/);
  });
});
