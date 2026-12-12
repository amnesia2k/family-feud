import { SiteIcon } from "@/components/site-icon";
import type { Answer, Question } from "@/games/survey-says/types.ts";

interface AnswerKeyProps {
  q: Question;
  revealed: string[];
  /** When given, every hidden row becomes one big button that runs this. */
  onPick?: (id: string) => void;
  /** What tapping a row does ("Reveal", "They said this"). */
  verb?: string;
}

/**
 * The private, ranked answer list. Each hidden answer is a whole-row button,
 * big enough to hit one-handed on a phone mid-round.
 */
export function AnswerKey({ q, revealed, onPick, verb }: AnswerKeyProps) {
  return (
    <ol className="flex flex-col gap-2" aria-label="Answer key">
      {q.answers.map((a, i) => {
        const shown = revealed.includes(a.id);
        return (
          <li key={a.id}>
            {onPick && !shown ? (
              <button
                type="button"
                onClick={() => onPick(a.id)}
                className="group flex min-h-16 w-full items-center gap-3 rounded-[var(--radius-control)] border-2 border-line bg-paper px-3 py-2 text-left transition-[transform,border-color,background-color] duration-[var(--duration-quick)] hover:border-brand hover:bg-brand-wash active:translate-y-[var(--piece-edge)] active:shadow-none sm:px-4"
                style={{ boxShadow: "0 var(--piece-edge) 0 var(--color-line)" }}
              >
                <AnswerBody a={a} rank={i + 1} tone="hidden" />
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand px-3 py-1.5 font-display text-sm font-bold text-on-brand">
                  <span className="sr-only sm:not-sr-only">{verb}</span> <SiteIcon name="arrow" className="h-4 w-4" />
                </span>
              </button>
            ) : (
              <div className={`flex min-h-16 items-center gap-3 rounded-[var(--radius-control)] border-2 px-3 py-2 sm:px-4 ${shown ? "border-brand bg-brand-wash" : "border-dashed border-line bg-paper"}`}>
                <AnswerBody a={a} rank={i + 1} tone={shown ? "shown" : "hidden"} />
                <span className={`flex shrink-0 items-center gap-1 font-display text-sm font-bold ${shown ? "text-brand" : "text-muted"}`}>
                  {shown ? (
                    <>
                      <SiteIcon name="check" className="h-4 w-4" /> On the board
                    </>
                  ) : (
                    <>
                      <SiteIcon name="eye-off" className="h-4 w-4" /> Hidden
                    </>
                  )}
                </span>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Rank, label, aliases and points: the part of a row both states share. */
function AnswerBody({ a, rank, tone }: { a: Answer; rank: number; tone: "shown" | "hidden" }) {
  return (
    <>
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-lg font-bold ${tone === "shown" ? "bg-brand text-on-brand" : "bg-surface-tint text-ink"}`}
      >
        <span className="sr-only">Number </span>
        {rank}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg leading-snug font-semibold break-words">{a.label}</span>
        {a.aliases.length > 0 && <span className="block text-sm text-muted">also: {a.aliases.join(", ")}</span>}
      </span>
      <span className="shrink-0 font-display text-xl font-bold tabular">
        {a.points}
        <span className="ml-0.5 text-xs text-muted">pts</span>
      </span>
    </>
  );
}
