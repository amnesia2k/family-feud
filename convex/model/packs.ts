import { isPlayable, validatePack } from "../../src/games/survey-says/pack.ts";
import { STARTER_PACK, STARTER_PACK_ID } from "../../src/games/survey-says/starter-pack.ts";
import type { Pack } from "../../src/games/survey-says/types.ts";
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
