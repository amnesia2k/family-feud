import { v } from "convex/values";
import { DEFAULT_LOOK, HEADING_FONTS, normalizeLook, PALETTES, TEXT_FONTS, type Look } from "../../src/platform/look.ts";
import type { QueryCtx } from "../_generated/server";
import type { RoomDoc } from "./rooms";

const oneOf = <T extends string>(options: readonly { id: T }[]) => {
  const [first, second, ...rest] = options.map((o) => v.literal(o.id));
  return v.union(first, second, ...rest);
};

/** A host's saved look; the allowed values come from src/platform/look.ts. */
export const lookValidator = v.object({
  headingFont: oneOf(HEADING_FONTS),
  textFont: oneOf(TEXT_FONTS),
  palette: oneOf(PALETTES),
});

/**
 * The look a room's TV and phones use: its host's. Not secret (fonts and
 * colours), so the public room queries can return it.
 */
export async function roomLook(ctx: QueryCtx, room: Pick<RoomDoc, "ownerId">): Promise<Look> {
  const owner = await ctx.db.get(room.ownerId);
  return owner?.look ? normalizeLook(owner.look) : DEFAULT_LOOK;
}
