import type { PackCardFacts } from "../../platform/pack-tools.ts";
import type { WordPackDetail } from "./types.ts";

/** "72 words" on a word pack's card. */
export function wordPackFacts(detail: unknown): PackCardFacts {
  const d = detail as WordPackDetail;
  return { summary: `${d.words} word${d.words === 1 ? "" : "s"}`, tags: [] };
}
