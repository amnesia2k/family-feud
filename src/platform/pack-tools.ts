import type { ComponentType } from "react";

/** How a game's pack shows on the Packs page: a line of facts and a few tags. */
export interface PackCardFacts {
  summary: string;
  tags: string[];
}

/** How many questions a pack preview shows: enough to judge the tone, not so many it spoils the game. */
export const PREVIEW_ITEMS = 8;

/** A pack as packs.get returns it: the server has parsed it with the game's own format. */
export interface PackPreviewProps {
  pack: unknown;
}

/**
 * A game's pack screens: the client half of its PackFormat (game-plugin.ts).
 * The Packs page and the pack editor route reach a game's packs only through
 * these, found with `packToolsFor` in the client registry.
 */
export interface PackTools {
  /** Reads the `detail` the server's PackFormat put on a pack summary. */
  describe: (detail: unknown) => PackCardFacts;
  /** The pack builder for one pack id. */
  Editor: ComponentType<{ id: string }>;
  /** "Make a pack with AI" for this game's kind of pack. */
  AiHelper: ComponentType<{ onImport: (text: string) => Promise<void> }>;
  /** One line under "New pack" for this game. */
  newPackHint: string;
  /**
   * The first few items of a pack, for the setup screen's "Preview", so a
   * host can check a pack fits the room before opening it. Optional: a game
   * without one simply has no Preview button.
   */
  Preview?: ComponentType<PackPreviewProps>;
}
