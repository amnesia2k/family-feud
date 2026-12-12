import { isPlayable, validatePack } from "../../src/games/survey-says/pack.ts";
import { STARTER_PACK, STARTER_PACK_ID } from "../../src/games/survey-says/starter-pack.ts";
import { LEGACY_GAME_ID } from "../../src/games/registry.ts";
import type { Pack } from "../../src/games/survey-says/types.ts";
import type { AnyGamePlugin } from "../../src/platform/game-plugin.ts";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { ErrorCode, fail } from "./errors";

export type PackDoc = Doc<"packs"> & { data: Pack };

export interface PackSummary {
  id: string;
  name: string;
  builtIn: boolean;
  practice: boolean;
  playable: boolean;
  errors: number;
  /** Main questions, so the create screen can warn when the rules need more rounds. */
  mainQuestions: number;
  updatedAt: number;
}

/** A pack the host may read: the built-in one, or one of their own. */
export async function loadPack(ctx: QueryCtx, ownerId: Id<"users"> | null, packId: string): Promise<Pack> {
  if (packId === STARTER_PACK_ID) return structuredClone(STARTER_PACK);
  return (await getOwnPack(ctx, ownerId, packId)).data;
}

/**
 * A pack for `game`: one it ships with, or one of the host's own made for
 * that game. Re-parsed on load, so a game only ever receives data its own
 * format accepts.
 */
export async function loadGamePack(ctx: QueryCtx, ownerId: Id<"users"> | null, game: AnyGamePlugin, packId: string): Promise<unknown> {
  const format = game.packs;
  if (!format) fail(ErrorCode.invalidInput, "This game doesn't use packs.");
  const builtIn = format.builtIn[packId];
  if (builtIn) return structuredClone(builtIn);
  const doc = await getOwnPack(ctx, ownerId, packId);
  // A pack made for another game reads as "not found", like someone else's.
  if ((doc.gameId ?? LEGACY_GAME_ID) !== game.id) fail(ErrorCode.packNotFound, "Pack not found.");
  const parsed = format.parse(doc.data);
  if ("error" in parsed) fail(ErrorCode.invalidInput, `That pack can't be read: ${parsed.error}`);
  return parsed.pack;
}

/** One of the host's own packs. Someone else's pack reads as "not found". */
export async function getOwnPack(ctx: QueryCtx, ownerId: Id<"users"> | null, packId: string): Promise<PackDoc> {
  const id = ctx.db.normalizeId("packs", packId);
  const doc = id ? await ctx.db.get(id) : null;
  if (!doc || ownerId === null || doc.ownerId !== ownerId) fail(ErrorCode.packNotFound, "Pack not found.");
  return doc as PackDoc;
}

export function summarize(pack: Pack, builtIn: boolean, updatedAt: number): PackSummary {
  const errors = validatePack(pack).filter((i) => i.level === "error").length;
  return {
    id: pack.id,
    name: pack.name,
    builtIn,
    practice: pack.practice,
    playable: isPlayable(pack),
    errors,
    mainQuestions: pack.main.length,
    updatedAt,
  };
}

/** The pack as stored: its `id` is always the document's ID. */
export function withId(pack: Pack, id: Id<"packs">): Pack {
  return { ...pack, id };
}
