import type { PackCardFacts } from "../../platform/pack-tools.ts";
import type { SurveySaysPackDetail } from "./plugin.ts";

/** "10 main questions", plus "Practice counts" when the numbers are made up. */
export function surveySaysPackFacts(detail: unknown): PackCardFacts {
  const d = detail as SurveySaysPackDetail;
  return { summary: `${d.mainQuestions} main question${d.mainQuestions === 1 ? "" : "s"}`, tags: d.practice ? ["Practice counts"] : [] };
}
