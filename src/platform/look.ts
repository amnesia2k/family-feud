/**
 * A host's look: the fonts and palette their pages, TV board and guests'
 * phones use (docs/ui-revamp-plan.md, decision U6). Light or dark is not part
 * of it: that is each device's own choice (src/features/theme/mode.ts).
 *
 * Shared by the browser and Convex, so both agree on the allowed values.
 */

export const HEADING_FONTS = [
  { id: "bricolage", label: "Bricolage Grotesque" },
  { id: "baloo", label: "Baloo 2" },
  { id: "lilita", label: "Lilita One" },
] as const;

export const TEXT_FONTS = [
  { id: "dm-sans", label: "DM Sans" },
  { id: "nunito", label: "Nunito" },
] as const;

export const PALETTES = [
  { id: "midnight", label: "Midnight & Mint", blurb: "A late-night party: deep plum, fresh mint and tangerine." },
  { id: "felt", label: "Felt & Coral", blurb: "A game-night table: felt green, coral and sunny yellow." },
] as const;

export type HeadingFont = (typeof HEADING_FONTS)[number]["id"];
export type TextFont = (typeof TEXT_FONTS)[number]["id"];
export type Palette = (typeof PALETTES)[number]["id"];

export type Look = { headingFont: HeadingFont; textFont: TextFont; palette: Palette };

export const DEFAULT_LOOK: Look = { headingFont: "baloo", textFont: "nunito", palette: "midnight" };

const isOneOf = <T extends string>(options: readonly { id: T }[], value: unknown): value is T => options.some((o) => o.id === value);

/** Any stored or partial look, with unknown values replaced by the defaults. */
export function normalizeLook(value: unknown): Look {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return {
    headingFont: isOneOf(HEADING_FONTS, v.headingFont) ? v.headingFont : DEFAULT_LOOK.headingFont,
    textFont: isOneOf(TEXT_FONTS, v.textFont) ? v.textFont : DEFAULT_LOOK.textFont,
    palette: isOneOf(PALETTES, v.palette) ? v.palette : DEFAULT_LOOK.palette,
  };
}
