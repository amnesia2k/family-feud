import { RULES } from "@/games/survey-says/rules.ts";

/** How many of the surveyed people the board accounts for. Over the survey size is an error. */
export function SurveyMeter({ total }: { total: number }) {
  const over = total > RULES.surveySize;
  const percent = Math.min(100, (total / RULES.surveySize) * 100);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className={`text-sm font-semibold ${over ? "text-strike" : ""}`}>
          {over ? "✕ " : ""}
          <span className="font-display text-lg font-bold tabular">{total}</span> of {RULES.surveySize} responses on the board
        </p>
      </div>
      <div
        className="h-3 overflow-hidden rounded-full border-2 border-line bg-canvas"
        role="meter"
        aria-label="Responses on the board"
        aria-valuemin={0}
        aria-valuemax={RULES.surveySize}
        aria-valuenow={Math.min(total, RULES.surveySize)}
      >
        <div className={`h-full rounded-full ${over ? "bg-strike" : "bg-brand"}`} style={{ width: `${percent}%` }} />
      </div>
      {!over && total < RULES.surveySize && total > 0 && <p className="text-sm text-muted">That&apos;s fine: less common answers can be left off the board.</p>}
    </div>
  );
}
