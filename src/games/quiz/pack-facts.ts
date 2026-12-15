import type { PackCardFacts } from "../../platform/pack-tools.ts";
import type { QuizPackDetail } from "./types.ts";

/** Categories shown as tags on a pack card; the rest are counted. */
const SHOWN_CATEGORIES = 2;

/** "12 questions", plus the first couple of categories. */
export function quizPackFacts(detail: unknown): PackCardFacts {
  const d = detail as QuizPackDetail;
  const more = d.categories.length - SHOWN_CATEGORIES;
  return {
    summary: `${d.questions} question${d.questions === 1 ? "" : "s"}`,
    tags: [...d.categories.slice(0, SHOWN_CATEGORIES), ...(more > 0 ? [`+${more} more`] : [])],
  };
}
