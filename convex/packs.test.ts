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
