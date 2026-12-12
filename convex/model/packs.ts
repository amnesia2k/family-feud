import { findGame, LEGACY_GAME_ID } from "../../src/games/registry.ts";
import type { AnyGamePlugin, PackFormat, PackSummary } from "../../src/platform/game-plugin.ts";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { ErrorCode, fail } from "./errors";

/** Packs are stored as `unknown`; each game's PackFormat reads them. */
type Format = PackFormat<unknown>;

/** The game a pack row belongs to. Packs made before M3 have no gameId: Survey Says. */
export function packGameId(doc: Pick<Doc<"packs">, "gameId">): string {
  return doc.gameId ?? LEGACY_GAME_ID;
}

/** A game that takes packs, or a validation error. */
export function packGame(gameId: string | undefined): { game: AnyGamePlugin; format: Format } {
  const game = findGame(gameId ?? LEGACY_GAME_ID);
  if (!game) fail(ErrorCode.invalidInput, "Unknown game.");
  if (!game.packs) fail(ErrorCode.invalidInput, `${game.name} doesn't use packs.`);
  return { game, format: game.packs as Format };
}

/**
 * A pack for `game`: one it ships with, or one of the host's own made for
 * that game. Re-parsed on load, so a game only ever receives data its own
 * format accepts.
 */
export async function loadGamePack(ctx: QueryCtx, ownerId: Id<"users"> | null, game: AnyGamePlugin, packId: string): Promise<unknown> {
  const format = game.packs as Format | undefined;
  if (!format) fail(ErrorCode.invalidInput, "This game doesn't use packs.");
  const builtIn = format.builtIn[packId];
  if (builtIn) return structuredClone(builtIn);
  const doc = await getOwnPack(ctx, ownerId, packId);
  // A pack made for another game reads as "not found", like someone else's.
  if (packGameId(doc) !== game.id) fail(ErrorCode.packNotFound, "Pack not found.");
  return parseOrFail(format, doc.data, "That pack can't be read: ");
}

/** One of the host's own packs. Someone else's pack reads as "not found". */
export async function getOwnPack(ctx: QueryCtx, ownerId: Id<"users"> | null, packId: string): Promise<Doc<"packs">> {
  const id = ctx.db.normalizeId("packs", packId);
  const doc = id ? await ctx.db.get(id) : null;
  if (!doc || ownerId === null || doc.ownerId !== ownerId) fail(ErrorCode.packNotFound, "Pack not found.");
  return doc;
}

/** Parse with the game's format, or throw a validation error. */
export function parseOrFail(format: Format, data: unknown, prefix = ""): unknown {
  const parsed = format.parse(data);
  if ("error" in parsed) fail(ErrorCode.invalidInput, `${prefix}${parsed.error}`);
  return parsed.pack;
}

export function summarize(game: AnyGamePlugin, format: Format, pack: unknown, builtIn: boolean, updatedAt: number): PackSummary {
  return {
    id: (pack as { id: string }).id,
    gameId: game.id,
    name: format.name(pack),
    builtIn,
    playable: format.isPlayable(pack),
    errors: format.validate(pack).filter((i) => i.level === "error").length,
    updatedAt,
    detail: format.detail(pack),
  };
}
