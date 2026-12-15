import { ConvexError } from "convex/values";
import { describe, expect, test } from "vitest";
import { STARTER_PACK, STARTER_PACK_ID } from "../src/games/survey-says/starter-pack.ts";
import { api } from "./_generated/api";
import { asHost, newBackend } from "./test.setup";

/** The numeric code a mutation or query rejected with. */
async function errorCode(p: Promise<unknown>): Promise<number | undefined> {
  try {
    await p;
  } catch (e) {
    if (e instanceof ConvexError) return (e.data as { code: number }).code;
    throw e;
  }
  return undefined;
}

describe("packs per game", () => {
  test("the builder creates a pack from its draft only when asked, with a real id", async () => {
    const host = asHost(newBackend());
    const draft = { id: "new", name: "Lagos Quiz", description: "", questions: [{ id: "q1", prompt: "Capital?", options: ["Abuja", "Lagos"], answers: [0] }] };
    const made = await host.mutation(api.packs.create, { gameId: "quiz-race", from: { kind: "draft", pack: draft } });
    const pack = made.pack as { id: string; name: string };
    expect(pack.name).toBe("Lagos Quiz");
    expect(pack.id).not.toBe("new");
    expect((await host.query(api.packs.list, { gameId: "quiz-race" })).find((p) => p.id === pack.id)?.playable).toBe(true);
    await expect(host.mutation(api.packs.create, { gameId: "quiz-race", from: { kind: "draft", pack: { ...draft, cover: "javascript:alert(1)" } } })).rejects.toThrow();
  });

  test("new packs belong to their game; pre-M3 packs with no gameId list under Survey Says", async () => {
    const t = newBackend();
    const host = asHost(t);
    const made = await host.mutation(api.packs.create, { gameId: "survey-says", from: { kind: "blank" } });
    // A pack saved before packs had a game id.
    const ownerId = await t.run(async (ctx) => (await ctx.db.query("users").first())!._id);
    await t.run((ctx) => ctx.db.insert("packs", { ownerId, name: "Old pack", data: { ...STARTER_PACK, id: "x", name: "Old pack" }, updatedAt: 1 }));

    const rows = await t.run((ctx) => ctx.db.query("packs").collect());
    expect(rows.find((r) => r._id === (made.pack as { id: string }).id)?.gameId).toBe("survey-says");

    const list = await host.query(api.packs.list, { gameId: "survey-says" });
    expect(list.map((p) => [p.builtIn, p.gameId])).toEqual([
      [true, "survey-says"],
      [false, "survey-says"],
      [false, "survey-says"],
    ]);
    // Newest first, the legacy row (updatedAt 1) last; detail carries Survey Says' facts.
    expect(list[2].name).toBe("Old pack");
    expect(list[0].detail).toEqual({ practice: STARTER_PACK.practice, mainQuestions: STARTER_PACK.main.length });
  });

  test("a client from before M3 (no gameId) still gets Survey Says", async () => {
    const t = newBackend();
    const host = asHost(t);
    await host.mutation(api.packs.create, { from: { kind: "blank" } });
    expect(await host.query(api.packs.list, {})).toHaveLength(2);
  });

  test("an unknown game is bad input, and built-in packs are read-only", async () => {
    const t = newBackend();
    const host = asHost(t);
    expect(await errorCode(host.query(api.packs.list, { gameId: "no-such-game" }))).toBe(2001);
    expect(await errorCode(host.mutation(api.packs.save, { id: STARTER_PACK_ID, pack: STARTER_PACK }))).toBe(3003);
    expect(await errorCode(host.mutation(api.packs.remove, { id: "not-a-pack" }))).toBe(3002);
  });
});

describe("packs across games", () => {
  test("listAll shows every game's built-in packs and the host's own, each tagged with its game", async () => {
    const t = newBackend();
    const host = asHost(t);
    const quiz = await host.mutation(api.packs.create, { gameId: "quiz-race", from: { kind: "blank" } });
    const survey = await host.mutation(api.packs.create, { gameId: "survey-says", from: { kind: "blank" } });
    const all = await host.query(api.packs.listAll, {});
    const ids = (p: { id: string }) => p.id;
    expect(all.filter((p) => p.builtIn).map(ids)).toEqual([STARTER_PACK_ID, "quiz-general", "quiz-naija", "words-party", "words-naija"]);
    const own = all.filter((p) => !p.builtIn);
    // Newest first.
    expect(own.map((p) => [p.id, p.gameId])).toEqual([
      [(survey.pack as { id: string }).id, "survey-says"],
      [(quiz.pack as { id: string }).id, "quiz-race"],
    ]);
    // Someone else sees the built-ins only.
    expect((await asHost(t, "someone-else").query(api.packs.listAll, {})).every((p) => p.builtIn)).toBe(true);
  });

  test("gameOf names a pack's game so the editor can open, and hides other hosts' packs", async () => {
    const t = newBackend();
    const host = asHost(t);
    const quiz = await host.mutation(api.packs.create, { gameId: "quiz-race", from: { kind: "blank" } });
    const quizId = (quiz.pack as { id: string }).id;
    expect(await host.query(api.packs.gameOf, { id: quizId })).toBe("quiz-race");
    expect(await host.query(api.packs.gameOf, { id: "quiz-naija" })).toBe("quiz-race");
    expect(await host.query(api.packs.gameOf, { id: STARTER_PACK_ID })).toBe("survey-says");
    expect(await host.query(api.packs.gameOf, { id: "not-a-pack" })).toBeNull();
    expect(await asHost(t, "someone-else").query(api.packs.gameOf, { id: quizId })).toBeNull();
    // The quiz editor loads it through the shared get.
    const got = await host.query(api.packs.get, { id: quizId, gameId: "quiz-race" });
    expect(got).toMatchObject({ builtIn: false });
  });
});
