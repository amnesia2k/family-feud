import { describe, expect, test } from "vitest";
import { STARTER_PACK_ID } from "../src/games/survey-says/starter-pack.ts";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { asHost, newBackend } from "./test.setup";

// Event Mode: one code for the night, phones that follow the game on now,
// and a leaderboard fed by every finished game.

async function eventWithGuests(names: string[]) {
  const t = newBackend();
  const host = asHost(t);
  const { eventId, code } = await host.mutation(api.events.create, { name: "Tolu's 30th" });
  const guests = [];
  for (const name of names) {
    const g = await t.mutation(api.events.join, { code, name, avatar: "fox" });
    if (!g.ok) throw new Error(g.error);
    guests.push({ name, token: g.token, guestId: g.guestId });
  }
  return { t, host, eventId, code, guests };
}

/** Ends a quiz with these scores, as if the questions had been played. */
async function finishQuiz(t: ReturnType<typeof newBackend>, roomId: Id<"rooms">, scores: Record<string, number>) {
  await t.run(async (ctx) => {
    const room = (await ctx.db.get(roomId))!;
    await ctx.db.patch(roomId, { state: { ...room.state, stage: "final", scores } });
  });
}

describe("event mode", () => {
  test("a host starts an event with its own join code, and only they see it", async () => {
    const { t, host, eventId, code } = await eventWithGuests([]);
    expect(code).toMatch(/^[A-Z0-9]{5}$/);
    expect(await host.query(api.events.mine, {})).toEqual([expect.objectContaining({ id: eventId, code, screen: "welcome" })]);
    expect((await asHost(t, "host-2").query(api.events.hostEvent, { eventId })).status).toBe("notFound");
    expect(await t.query(api.events.lookup, { code: code.toLowerCase() })).toMatchObject({ eventId, name: "Tolu's 30th" });
    // A plain game's own event has no code and isn't an Event Mode event.
    await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID });
    expect(await host.query(api.events.mine, {})).toHaveLength(1);
  });

  test("guests join once by name; a taken name or a bad avatar is refused", async () => {
    const { t, code } = await eventWithGuests(["Ada"]);
    expect(await t.mutation(api.events.join, { code, name: "ada" })).toMatchObject({ ok: false, code: "taken" });
    await expect(t.mutation(api.events.join, { code, name: "Bo", avatar: "<script>" })).rejects.toThrow(/avatar/);
    await expect(t.mutation(api.events.join, { code: "NOPE1", name: "Bo" })).rejects.toThrow(/No event/);
  });

  test("a game added to the event waits in the lineup; Start puts it on, and a guest joins it with their event token", async () => {
    const { t, host, eventId, code, guests } = await eventWithGuests(["Ada"]);
    const [ada] = guests;
    const { roomId, code: roomCode } = await host.mutation(api.rooms.create, { gameId: "quiz-race", packId: "quiz-naija", eventId });
    const waiting = await t.query(api.events.guest, { code, token: ada.token });
    if (waiting.status !== "ok") throw new Error(waiting.status);
    expect(waiting.event).toMatchObject({ screen: "welcome", started: false });
    expect(waiting.current).toBeNull();

    expect(await host.mutation(api.events.start, { eventId })).toEqual({ roomId });
    const phone = await t.query(api.events.guest, { code, token: ada.token });
    if (phone.status !== "ok") throw new Error(phone.status);
    expect(phone.event.screen).toBe("game");
    expect(phone.current).toMatchObject({ roomId, code: roomCode, gameId: "quiz-race", mode: "players", open: true });

    const joined = await t.mutation(api.participants.join, { code: roomCode, name: ada.name, token: ada.token });
    if (!joined.ok) throw new Error(joined.error);
    // The same token works in the game: one secret for the whole night.
    expect(joined.token).toBe(ada.token);
    expect((await t.query(api.participants.view, { roomId, token: ada.token })).status).toBe("ok");
    const info = await t.query(api.participants.joinInfo, { code: roomCode });
    expect(info?.eventCode).toBe(code);
  });

  test("finished games add points by place, and the board ranks guests", async () => {
    const { t, host, eventId, code, guests } = await eventWithGuests(["Ada", "Bo", "Cy"]);
    const play = async (scores: Record<string, number>) => {
      const { roomId, code: roomCode } = await host.mutation(api.rooms.create, { gameId: "quiz-race", packId: "quiz-naija", eventId });
      const ids: Record<string, string> = {};
      for (const g of guests) {
        const j = await t.mutation(api.participants.join, { code: roomCode, name: g.name, token: g.token });
        if (!j.ok) throw new Error(j.error);
        ids[g.name] = j.you.participantId;
      }
      await finishQuiz(t, roomId, Object.fromEntries(Object.entries(scores).map(([name, s]) => [ids[name], s])));
    };
    await play({ Ada: 900, Bo: 500, Cy: 100 });
    await play({ Ada: 0, Bo: 800, Cy: 800 });

    const board = await t.query(api.events.display, { eventId });
    if (board.status !== "ok") throw new Error(board.status);
    // Ada 3 + 1 (third), Bo 2 + 3, Cy 1 + 3 (tied first).
    expect(board.board.map((s) => [s.name, s.points, s.rank])).toEqual([
      ["Bo", 5, 1],
      ["Ada", 4, 2],
      ["Cy", 4, 2],
    ]);
    expect(board.gamesPlayed).toBe(2);

    const phone = await t.query(api.events.guest, { code, token: guests[0].token });
    if (phone.status !== "ok") throw new Error(phone.status);
    expect(phone.you).toMatchObject({ name: "Ada", points: 4, rank: 2 });
  });

  test("the host switches the TV's screen and removes a guest", async () => {
    const { t, host, eventId, code, guests } = await eventWithGuests(["Ada"]);
    await expect(host.mutation(api.events.setScreen, { eventId, screen: "game" })).rejects.toThrow(/Start a game/);
    await host.mutation(api.events.setScreen, { eventId, screen: "results" });
    expect((await host.query(api.events.mine, {}))[0].screen).toBe("results");
    await expect(asHost(t, "host-2").mutation(api.events.setScreen, { eventId, screen: "break" })).rejects.toThrow(/Event not found/);

    await host.mutation(api.events.removeGuest, { eventId, guestId: guests[0].guestId });
    expect((await t.query(api.events.guest, { code, token: guests[0].token })).status).toBe("revoked");
  });

  test("ending an event shows the results and closes it to new guests and games, until it is reopened", async () => {
    const { t, host, eventId, code } = await eventWithGuests(["Ada"]);
    await host.mutation(api.events.end, { eventId });
    expect((await host.query(api.events.mine, {}))[0]).toMatchObject({ ended: true, screen: "results" });
    expect(await t.query(api.events.lookup, { code })).toMatchObject({ ended: true });
    expect(await t.mutation(api.events.join, { code, name: "Bo" })).toMatchObject({ ok: false, code: "closed" });
    await expect(host.mutation(api.rooms.create, { gameId: "quiz-race", packId: "quiz-naija", eventId })).rejects.toThrow(/ended/);
    await expect(host.mutation(api.events.setScreen, { eventId, screen: "welcome" })).rejects.toThrow(/Reopen/);
    await expect(asHost(t, "host-2").mutation(api.events.end, { eventId })).rejects.toThrow(/Event not found/);

    await host.mutation(api.events.reopen, { eventId });
    expect((await host.query(api.events.mine, {}))[0]).toMatchObject({ ended: false, screen: "break" });
    expect((await t.mutation(api.events.join, { code, name: "Bo" })).ok).toBe(true);
  });

  test("the lineup runs in order, can be reordered, and Next game skips what's been played", async () => {
    const { t, host, eventId } = await eventWithGuests([]);
    await expect(host.mutation(api.events.start, { eventId })).rejects.toThrow(/Add a game/);
    const add = async () => (await host.mutation(api.rooms.create, { gameId: "quiz-race", packId: "quiz-naija", eventId })).roomId;
    const [a, b, c] = [await add(), await add(), await add()];
    const order = async () => {
      const r = await host.query(api.events.hostEvent, { eventId });
      if (r.status !== "ok") throw new Error(r.status);
      return r.games.map((g) => [g.id, g.status]);
    };
    expect(await order()).toEqual([[a, "upcoming"], [b, "upcoming"], [c, "upcoming"]]);

    await host.mutation(api.events.move, { eventId, roomId: c, by: -1 });
    expect((await order()).map(([id]) => id)).toEqual([a, c, b]);

    await host.mutation(api.events.start, { eventId });
    // "Play this one next": b jumps straight after the game on now.
    await host.mutation(api.events.playNext, { eventId, roomId: b });
    expect(await order()).toEqual([[a, "current"], [b, "upcoming"], [c, "upcoming"]]);
    const bar = await host.query(api.events.bar, { eventId });
    expect(bar).toMatchObject({ position: 1, total: 3, current: { roomId: a }, next: { roomId: b } });

    // c is finished already (say, played early from the console): Next skips it at the end.
    await finishQuiz(t, c, {});
    expect(await host.mutation(api.events.next, { eventId })).toEqual({ roomId: b });
    await expect(host.mutation(api.events.next, { eventId })).rejects.toThrow(/last game/);

    // A game on now or already played can't be removed; an unplayed one can.
    await expect(host.mutation(api.events.removeGame, { eventId, roomId: b })).rejects.toThrow(/on now/);
    await expect(host.mutation(api.events.removeGame, { eventId, roomId: c })).rejects.toThrow(/played/);
    const d = await add();
    await host.mutation(api.events.removeGame, { eventId, roomId: d });
    expect((await order()).map(([id]) => id)).toEqual([a, b, c]);
  });
});
