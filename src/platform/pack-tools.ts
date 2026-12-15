import type { ComponentType } from "react";

/** How a game's pack shows on the Packs page: a line of facts and a few tags. */
export interface PackCardFacts {
  summary: string;
  tags: string[];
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
}
