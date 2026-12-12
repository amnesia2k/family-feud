import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import type { Section } from "@/games/survey-says/pack.ts";
import { RULES } from "@/games/survey-says/rules.ts";
import type { Answer } from "@/games/survey-says/types.ts";
import { AliasInput } from "./alias-input.tsx";

interface AnswerRowProps {
  answer: Answer;
  /** 0-based rank on the board. */
  rank: number;
  /** The first row shows its labels; later rows keep them for screen readers only. */
  first: boolean;
  questionId: string;
  section: Section;
  multiplier: number;
  readOnly: boolean;
  tiedUp: boolean;
  tiedDown: boolean;
  /** Sudden Death only: this row may be picked as the No. 1 answer among tied tops. */
  canDesignateTop: boolean;
  designatedTop: boolean;
  onPatch: (patch: Partial<Answer>) => void;
  onRemove: () => void;
  onMoveTie: (dir: -1 | 1) => void;
  onDesignateTop: () => void;
}

/** One answer: its rank, words, survey count, alternatives and, when tied, the tie order. */
export function AnswerRow(props: AnswerRowProps) {
  const { answer: a, rank, first, questionId, section, multiplier, readOnly, tiedUp, tiedDown } = props;
  const tied = tiedUp || tiedDown;
  const labelClass = first ? "label" : "sr-only";

  return (
    <li className="flex flex-col gap-3 rounded-[var(--radius-panel)] border-2 border-line bg-paper p-3 sm:p-4">
      <div className="flex flex-wrap items-end gap-2 sm:flex-nowrap">
        <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[var(--radius-control)] bg-accent font-display leading-none font-bold text-on-accent" style={{ boxShadow: "0 3px 0 var(--color-accent-edge)" }}>
          <span className="sr-only">Rank </span>
          <span className="text-lg">{rank + 1}</span>
        </span>
        <div className="flex min-w-[9rem] flex-1 flex-col gap-1">
          <label className={labelClass} htmlFor={`label-${a.id}`}>
            Answer
          </label>
          <input id={`label-${a.id}`} className="input" value={a.label} disabled={readOnly} onChange={(e) => props.onPatch({ label: e.target.value })} />
        </div>
        <div className="flex w-24 shrink-0 flex-col gap-1">
          <label className={labelClass} htmlFor={`count-${a.id}`}>
            Survey count
          </label>
          <input
            id={`count-${a.id}`}
            className="input text-center font-display text-lg font-black tabular"
            inputMode="numeric"
            value={String(a.points)}
            disabled={readOnly}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              props.onPatch({ points: v === "" ? 0 : Math.min(RULES.surveySize, Number.parseInt(v, 10)) });
            }}
            aria-describedby={first ? `guide-${questionId}` : undefined}
          />
        </div>
        {!readOnly && (
          <button
            type="button"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-[var(--radius-control)] text-strike hover:bg-strike-tint"
            onClick={props.onRemove}
            aria-label={`Remove answer ${a.label || rank + 1}`}
          >
            <SiteIcon name="trash" className="h-5 w-5" />
          </button>
        )}
      </div>

      {(tied || (multiplier > 1 && a.points > 0)) && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          {tied && <Chip tone="accent">Tied count</Chip>}
          {multiplier > 1 && a.points > 0 && (
            <span>
              {a.points} base points × {multiplier} = <strong className="text-ink tabular">{a.points * multiplier}</strong> {section === "suddenDeath" ? "in Sudden Death" : "if awarded in this round"}
            </span>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label className="label" htmlFor={`alias-${a.id}`}>
          Also accept <span className="font-normal text-muted">(optional, comma separated)</span>
        </label>
        <AliasInput id={`alias-${a.id}`} value={a.aliases} disabled={readOnly} onChange={(aliases) => props.onPatch({ aliases })} />
      </div>

      {tied && !readOnly && (
        <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-control)] bg-surface-tint p-2">
          <span className="px-1 font-display text-sm font-bold">Tie order</span>
          <Button variant="secondary" size="sm" disabled={!tiedUp} onClick={() => props.onMoveTie(-1)}>
            ↑ Rank higher
          </Button>
          <Button variant="secondary" size="sm" disabled={!tiedDown} onClick={() => props.onMoveTie(1)}>
            ↓ Rank lower
          </Button>
          {props.canDesignateTop && (
            <label className="flex min-h-10 items-center gap-2 px-1 text-sm font-semibold">
              <input type="radio" className="h-5 w-5 accent-brand" name={`top-${questionId}`} checked={props.designatedTop} onChange={props.onDesignateTop} />
              Designate as No. 1
            </label>
          )}
        </div>
      )}
    </li>
  );
}
