import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { asHost, newBackend } from "./test.setup";

// Pictures on the image host: every signed upload is recorded, and the
// hourly collector deletes the ones nothing uses. Cloudinary itself is
// replaced by a stubbed fetch.

const DAY_MS = 24 * 60 * 60 * 1000;

/** A stand-in for Cloudinary's delete endpoint that reports every asked-for ID as deleted. */
function cloudinaryDeletes() {
  return vi.fn(async (input: string | URL) => {
    const names = new URL(String(input)).searchParams.getAll("public_ids[]");
    return new Response(JSON.stringify({ deleted: Object.fromEntries(names.map((n) => [n, "deleted"])) }), { status: 200 });
  });
}

/** Signs `n` uploads for the host and returns their public IDs. */
async function upload(host: ReturnType<typeof asHost>, n: number): Promise<string[]> {
  const ids = [];
  for (let i = 0; i < n; i++) ids.push((await host.action(api.media.signUpload, {})).fields.public_id);
  return ids;
}

/** Makes every recorded picture look three days old, past the grace period. */
async function ageImages(t: ReturnType<typeof newBackend>) {
  await t.run(async (ctx) => {
    const old = Date.now() - 3 * DAY_MS;
    for (const row of await ctx.db.query("images").collect()) await ctx.db.patch(row._id, { createdAt: old, checkedAt: old });
  });
}

async function imageIds(t: ReturnType<typeof newBackend>): Promise<string[]> {
  return t.run(async (ctx) => (await ctx.db.query("images").collect()).map((r) => r.publicId).sort());
}

describe("picture uploads and clean-up", () => {
  beforeEach(() => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo-cloud");
    vi.stubEnv("CLOUDINARY_API_KEY", "key");
    vi.stubEnv("CLOUDINARY_API_SECRET", "secret");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test("a signed upload carries a server-chosen ID that is recorded first", async () => {
    const t = newBackend();
    const [id] = await upload(asHost(t), 1);
    expect(id).toMatch(/^pd_[a-z0-9]{24}$/);
    expect(await imageIds(t)).toEqual([id]);
  });

  test("a host can't start more than 120 uploads an hour", async () => {
    const t = newBackend();
    const host = asHost(t);
    await upload(host, 1);
    await t.run(async (ctx) => {
      const { ownerId } = (await ctx.db.query("images").first())!;
      for (let i = 0; i < 119; i++) await ctx.db.insert("images", { publicId: `pd_filler${i}`, ownerId, createdAt: Date.now(), checkedAt: Date.now() });
    });
    await expect(host.action(api.media.signUpload, {})).rejects.toThrow(/a lot of pictures/);
  });

  test("deletes old pictures nothing uses and keeps the ones a pack or recent room shows", async () => {
    const t = newBackend();
    const host = asHost(t);
    const [inPack, inRoom, unused] = await upload(host, 3);
    await ageImages(t);
    // One more, too new to judge: an editor may still be about to save it.
    const [newOne] = await upload(host, 1);
    await t.run(async (ctx) => {
      const { ownerId } = (await ctx.db.query("images").first())!;
      // Stored with the folder in front, as some Cloudinary folder modes do.
      await ctx.db.insert("packs", { ownerId, gameId: "quiz-race", name: "P", data: { cover: `partydeck/quiz/${inPack}` }, updatedAt: Date.now() });
      // A game in play keeps its own copy of the pack.
      await ctx.db.insert("rooms", { ownerId, code: "ABCD", gameId: "quiz-race", state: { pack: { cover: inRoom } }, revision: 1, updatedAt: Date.now() });
    });
    const fetch = cloudinaryDeletes();
    vi.stubGlobal("fetch", fetch);

    await t.action(internal.media.collect, {});

    const asked = fetch.mock.calls.flatMap(([url]) => new URL(String(url)).searchParams.getAll("public_ids[]"));
    expect(asked).toEqual([unused, `partydeck/quiz/${unused}`]);
    expect(await imageIds(t)).toEqual([inPack, inRoom, newOne].sort());
    // The kept ones aren't looked at again until another grace period passes.
    fetch.mockClear();
    await t.action(internal.media.collect, {});
    expect(fetch).not.toHaveBeenCalled();
  });

  test("nothing is forgotten while Cloudinary is down; the next run finishes the job", async () => {
    const t = newBackend();
    const [id] = await upload(asHost(t), 1);
    await ageImages(t);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    await expect(t.action(internal.media.collect, {})).rejects.toThrow(/HTTP 500/);
    expect(await imageIds(t)).toEqual([id]);

    vi.stubGlobal("fetch", cloudinaryDeletes());
    await t.action(internal.media.collect, {});
    expect(await imageIds(t)).toEqual([]);
  });
});
