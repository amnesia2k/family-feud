import type { Pack } from "@/games/survey-says/types.ts";

/** A file name from the pack's name: "Game Night #2" becomes "game-night-2.json". */
export function packFileName(name: string): string {
  return `${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "pack"}.json`;
}

/** Downloads the pack as a JSON file the importer can read back. */
export function downloadPackJson(pack: Pack) {
  const blob = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = packFileName(pack.name);
  a.click();
  URL.revokeObjectURL(a.href);
}
