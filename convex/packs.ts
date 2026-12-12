import { v } from "convex/values";
import { blankPack, fillImportDefaults, parsePack, validatePack } from "../src/games/survey-says/pack.ts";
import { STARTER_PACK, STARTER_PACK_ID } from "../src/games/survey-says/starter-pack.ts";
import type { Pack } from "../src/games/survey-says/types.ts";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { requireHost } from "./model/auth";
import { ErrorCode, fail } from "./model/errors";
import { getOwnPack, loadPack, summarize, withId, type PackDoc } from "./model/packs";
import { currentUser, ensureUser } from "./model/users";

/** Most packs one host keeps, so the list query stays one small read. */
const MAX_PACKS = 200;

/** The built-in pack first, then the host's own, most recently edited first. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireHost(ctx);
    const host = await currentUser(ctx);
    // No row yet means no packs yet: the built-in one is still listed.
    const mine = host
      ? await ctx.db
          .query("packs")
          .withIndex("by_owner_and_updated", (q) => q.eq("ownerId", host._id))
          .order("desc")
          .take(MAX_PACKS)
      : [];
    return [summarize(STARTER_PACK, true, 0), ...mine.map((d) => summarize((d as PackDoc).data, false, d.updatedAt))];
  },
});

/** One pack for the editor, with its validation issues. */
export const get = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    await requireHost(ctx);
    const host = await currentUser(ctx);
    const pack = await loadPack(ctx, host?._id ?? null, id);
    return { pack, builtIn: id === STARTER_PACK_ID, issues: validatePack(pack) };
  },
});

/** A new pack: blank, a copy of one the host can read, or imported JSON. */
export const create = mutation({
  args: {
    from: v.union(
      v.object({ kind: v.literal("blank") }),
      v.object({ kind: v.literal("copy"), id: v.string() }),
      v.object({ kind: v.literal("import"), json: v.any() }),
    ),
  },
  handler: async (ctx, { from }) => {
    const host = await ensureUser(ctx);
    let base: unknown;
    if (from.kind === "blank") base = blankPack();
    else if (from.kind === "copy") {
      const src = await loadPack(ctx, host._id, from.id);
      base = { ...src, name: `${src.name} (copy)` };
    } else {
      const json = fillImportDefaults(from.json);
      // parsePack needs an id; the real one is the new document's.
      base = json && typeof json === "object" && !Array.isArray(json) ? { ...(json as object), id: "import" } : json;
    }
    const pack = parseOrFail(base);
    const id = await ctx.db.insert("packs", { ownerId: host._id, name: pack.name, data: pack, updatedAt: Date.now() });
    const saved = withId(pack, id);
    await ctx.db.patch(id, { data: saved });
    return { pack: saved, issues: validatePack(saved) };
  },
});

/** Save a draft. Drafts may be incomplete; only playable packs can start a game. */
export const save = mutation({
  args: { id: v.string(), pack: v.any() },
  handler: async (ctx, { id, pack: input }) => {
    const host = await ensureUser(ctx);
    if (id === STARTER_PACK_ID) fail(ErrorCode.packReadOnly, "The built-in pack is read-only. Duplicate it to edit.");
    const doc = await getOwnPack(ctx, host._id, id);
    const pack = withId(parseOrFail(input), doc._id);
    await ctx.db.patch(doc._id, { name: pack.name, data: pack, updatedAt: Date.now() });
    return { pack, issues: validatePack(pack) };
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const host = await ensureUser(ctx);
    await deleteOwnPack(ctx, host._id, id);
    return null;
  },
});

async function deleteOwnPack(ctx: MutationCtx, ownerId: Id<"users">, id: string) {
  const doc = await getOwnPack(ctx, ownerId, id);
  await ctx.db.delete(doc._id);
}

function parseOrFail(input: unknown): Pack {
  const parsed = parsePack(input);
  if ("error" in parsed) fail(ErrorCode.invalidInput, parsed.error);
  return parsed.pack;
}
