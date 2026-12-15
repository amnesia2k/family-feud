import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireHost } from "./model/auth";
import { ErrorCode, fail } from "./model/errors";
import { getOwnPack, loadGamePack, packGame, packGameId, parseOrFail, summarize } from "./model/packs";
import { currentUser, ensureUser } from "./model/users";
import type { PackFormat } from "../src/platform/game-plugin.ts";
import { builtInPackGame, findGame, isBuiltInPack, LEGACY_GAME_ID, packGames } from "../src/games/registry.ts";

/** Most packs one host keeps per game, so the list query stays one small read. */
const MAX_PACKS = 200;

/** Missing means Survey Says, so a client from before M3 keeps working. */
const gameIdArg = v.optional(v.string());

/** A game's built-in packs first, then the host's own for that game, most recently edited first. */
export const list = query({
  args: { gameId: gameIdArg },
  handler: async (ctx, { gameId }) => {
    await requireHost(ctx);
    const { game, format } = packGame(gameId);
    const host = await currentUser(ctx);
    // No row yet means no packs yet: the built-in ones are still listed.
    const mine = host ? await ownPacks(ctx, host._id, game.id) : [];
    return [
      ...Object.values(format.builtIn).map((p) => summarize(game, format, p, true, 0)),
      ...mine.map((d) => summarize(game, format, d.data, false, d.updatedAt)),
    ];
  },
});

/** Most of the host's own packs the all-games list reads in one go. */
const MAX_ALL_PACKS = 400;

/**
 * Every pack the host can use, across all games: each game's built-in packs
 * first, then the host's own, most recently edited first. Each summary
 * carries its gameId, so the Packs page can filter and label by game.
 */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireHost(ctx);
    const builtIns = packGames().flatMap((game) => {
      const format = game.packs as PackFormat<unknown>;
      return Object.values(format.builtIn).map((p) => summarize(game, format, p, true, 0));
    });
    const host = await currentUser(ctx);
    if (!host) return builtIns;
    const rows = await ctx.db
      .query("packs")
      .withIndex("by_owner_and_updated", (q) => q.eq("ownerId", host._id))
      .order("desc")
      .take(MAX_ALL_PACKS);
    // A pack whose game this deployment doesn't run is skipped, not an error.
    const own = rows.flatMap((d) => {
      const game = findGame(packGameId(d));
      if (!game?.packs || game.devOnly) return [];
      return [summarize(game, game.packs as PackFormat<unknown>, d.data, false, d.updatedAt)];
    });
    return [...builtIns, ...own];
  },
});

/**
 * Which game a pack belongs to, so the editor route can open the right
 * editor. Null for a pack that doesn't exist or isn't the host's.
 */
export const gameOf = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    await requireHost(ctx);
    const builtIn = builtInPackGame(id);
    if (builtIn) return builtIn.id;
    const host = await currentUser(ctx);
    const packId = ctx.db.normalizeId("packs", id);
    const doc = packId ? await ctx.db.get(packId) : null;
    if (!host || !doc || doc.ownerId !== host._id) return null;
    return findGame(packGameId(doc))?.packs ? packGameId(doc) : null;
  },
});

/**
 * The host's packs for one game. Packs made before M3 have no gameId and
 * belong to Survey Says, so its list also reads the rows with none.
 */
async function ownPacks(ctx: QueryCtx, ownerId: Id<"users">, gameId: string) {
  const byGame = (id: string | undefined) =>
    ctx.db
      .query("packs")
      .withIndex("by_owner_game_and_updated", (q) => q.eq("ownerId", ownerId).eq("gameId", id))
      .order("desc")
      .take(MAX_PACKS);
  const rows = await byGame(gameId);
  if (gameId !== LEGACY_GAME_ID) return rows;
  const legacy = await byGame(undefined);
  return [...rows, ...legacy].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_PACKS);
}

/** One pack for the editor, with its validation issues. */
export const get = query({
  args: { id: v.string(), gameId: gameIdArg },
  handler: async (ctx, { id, gameId }) => {
    await requireHost(ctx);
    const { game, format } = packGame(gameId);
    const host = await currentUser(ctx);
    const pack = await loadGamePack(ctx, host?._id ?? null, game, id);
    return { pack, builtIn: id in format.builtIn, issues: format.validate(pack) };
  },
});

/**
 * A new pack: blank, a copy of one the host can read, imported JSON, or a
 * draft written in the pack builder (the builder only creates the pack when
 * the host presses Create, so an abandoned "New pack" leaves nothing behind).
 */
export const create = mutation({
  args: {
    gameId: gameIdArg,
    from: v.union(
      v.object({ kind: v.literal("blank") }),
      v.object({ kind: v.literal("copy"), id: v.string() }),
      v.object({ kind: v.literal("import"), json: v.any() }),
      v.object({ kind: v.literal("draft"), pack: v.any() }),
    ),
  },
  handler: async (ctx, { gameId, from }) => {
    const host = await ensureUser(ctx);
    const { game, format } = packGame(gameId);
    let base: unknown;
    if (from.kind === "blank") base = format.blank();
    else if (from.kind === "copy") {
      const src = (await loadGamePack(ctx, host._id, game, from.id)) as { name: string };
      base = { ...src, name: `${src.name} (copy)` };
    } else if (from.kind === "draft") {
      // Parsing needs an id; the real one is the new document's.
      base = from.pack && typeof from.pack === "object" && !Array.isArray(from.pack) ? { ...(from.pack as object), id: "draft" } : from.pack;
    } else {
      const json = format.importDefaults ? format.importDefaults(from.json) : from.json;
      // Parsing needs an id; the real one is the new document's.
      base = json && typeof json === "object" && !Array.isArray(json) ? { ...(json as object), id: "import" } : json;
    }
    const pack = parseOrFail(format, base);
    const id = await ctx.db.insert("packs", { ownerId: host._id, gameId: game.id, name: format.name(pack), data: pack, updatedAt: Date.now() });
    const saved = format.withId(pack, id);
    await ctx.db.patch(id, { data: saved });
    return { pack: saved, issues: format.validate(saved) };
  },
});

/** Save a draft. Drafts may be incomplete; only playable packs can start a game. */
export const save = mutation({
  args: { id: v.string(), pack: v.any() },
  handler: async (ctx, { id, pack: input }) => {
    const host = await ensureUser(ctx);
    const doc = await ownEditablePack(ctx, host._id, id);
    const { format } = packGame(packGameId(doc));
    const pack = format.withId(parseOrFail(format, input), doc._id);
    await ctx.db.patch(doc._id, { name: format.name(pack), data: pack, updatedAt: Date.now() });
    return { pack, issues: format.validate(pack) };
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const host = await ensureUser(ctx);
    const doc = await ownEditablePack(ctx, host._id, id);
    await ctx.db.delete(doc._id);
    return null;
  },
});

/** One of the host's own packs; a built-in pack's ID gets a clear "read-only". */
async function ownEditablePack(ctx: QueryCtx, ownerId: Id<"users">, id: string) {
  if (isBuiltInPack(id)) fail(ErrorCode.packReadOnly, "Built-in packs are read-only. Duplicate one to edit it.");
  return getOwnPack(ctx, ownerId, id);
}
