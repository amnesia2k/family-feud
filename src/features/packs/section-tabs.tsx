import { SECTION_LABEL, type PackIssue, type Section } from "@/games/survey-says/pack.ts";
import type { Pack } from "@/games/survey-says/types.ts";

export const SECTIONS = ["main", "suddenDeath", "fastMoney"] as const satisfies readonly Section[];

interface SectionTabsProps {
  pack: Pack;
  issues: PackIssue[];
  active: Section;
  onPick: (section: Section) => void;
}

/**
 * Switches between main rounds, Sudden Death and Fast Money. Sticks under the
 * phone top bar (64px plus its border) and near the top on desktop.
 */
export function SectionTabs({ pack, issues, active, onPick }: SectionTabsProps) {
  return (
    <nav className="sticky top-[4.5rem] z-10 grid grid-cols-3 gap-1 rounded-[var(--radius-panel)] border-2 border-line bg-paper p-1 lg:top-4" aria-label="Pack sections">
      {SECTIONS.map((sec) => {
        const errors = issues.filter((i) => i.section === sec && i.level === "error").length;
        const on = active === sec;
        return (
          <button
            key={sec}
            type="button"
            onClick={() => onPick(sec)}
            aria-current={on}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] px-2 py-1 font-display text-sm leading-tight font-bold transition-colors sm:flex-row sm:gap-2 ${
              on ? "bg-brand text-on-brand" : "text-ink hover:bg-surface-tint"
            }`}
          >
            <span>{SECTION_LABEL[sec]}</span>
            <span className="flex items-center gap-1">
              <span className={`text-xs font-semibold ${on ? "opacity-85" : "text-muted"}`}>{pack[sec].length}</span>
              {errors > 0 && (
                <span className={`rounded-full px-1.5 text-xs ${on ? "bg-paper text-strike" : "bg-strike text-on-brand"}`}>
                  {errors}
                  <span className="sr-only"> issue{errors === 1 ? "" : "s"}</span>
                </span>
              )}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
