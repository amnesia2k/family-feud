import { RulesGlance } from "./rules-glance.tsx";
import { RulesGuide } from "./rules-guide.tsx";
import { RulesToc } from "./rules-toc.tsx";

/** Survey Says' full rules: the six-point summary, chapter links, then the guide. */
export function SurveySaysRules() {
  return (
    <div className="flex flex-col gap-10">
      <RulesGlance />
      <RulesToc compact />
      <RulesGuide />
    </div>
  );
}
