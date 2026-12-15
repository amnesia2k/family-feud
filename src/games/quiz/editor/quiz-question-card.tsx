"use client";

import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";
import { Select } from "@/components/ui/select.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE, type TeamSlot } from "@/components/ui/team-palette.ts";
import { IssueList } from "@/features/packs/issue-list.tsx";
import { CATEGORY_MAX, MAX_OPTIONS, MIN_OPTIONS, OPTION_MAX, PROMPT_MAX, type QuizPackIssue, type QuizQuestion } from "../types.ts";

/** Options wear team slots 1 to 4 on every screen, so each has a shape as well as a colour. */
const OPTION_SLOTS: TeamSlot[] = [1, 2, 3, 4];

/** Time choices for one question; "" plays it at the room's setting. */
const TIME_OPTIONS = [
  { value: "", label: "Room's time" },
  { value: "10", label: "10 seconds" },
  { value: "20", label: "20 seconds" },
  { value: "30", label: "30 seconds" },
  { value: "60", label: "60 seconds" },
];

interface QuizQuestionCardProps {
  index: number;
  total: number;
  q: QuizQuestion;
  readOnly: boolean;
  issues: QuizPackIssue[];
  onChange: (q: QuizQuestion) => void;
  onRemove?: () => void;
  onMove: (by: -1 | 1) => void;
}

/** One question: category, prompt, up to four options with the right one marked, and its time. */
export function QuizQuestionCard({ index, total, q, readOnly, issues, onChange, onRemove, onMove }: QuizQuestionCardProps) {
  const setOption = (i: number, text: string) => onChange({ ...q, options: q.options.map((o, j) => (j === i ? text : o)) });
  const removeOption = (i: number) => {
    // Keep the right answer pointing at the same option after the list shifts.
    const answer = i === q.answer ? 0 : i < q.answer ? q.answer - 1 : q.answer;
    onChange({ ...q, options: q.options.filter((_, j) => j !== i), answer });
  };
  const addOption = () => onChange({ ...q, options: [...q.options, ""] });
  const name = `q-${q.id}`;

  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 sm:p-6" aria-labelledby={`${name}-title`}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 id={`${name}-title`} className="min-w-0 flex-1 font-display text-lg font-bold">
          Question {index + 1}
        </h2>
        {!readOnly && (
          <div className="flex gap-1">
            <button type="button" className="mode-toggle !h-9 !w-9" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move question ${index + 1} up`} title="Move up">
              <SiteIcon name="arrow" className="h-4 w-4 -rotate-90" />
            </button>
            <button type="button" className="mode-toggle !h-9 !w-9" disabled={index === total - 1} onClick={() => onMove(1)} aria-label={`Move question ${index + 1} down`} title="Move down">
              <SiteIcon name="arrow" className="h-4 w-4 rotate-90" />
            </button>
            {onRemove && (
              <button type="button" className="mode-toggle !h-9 !w-9 !text-strike" onClick={onRemove} aria-label={`Remove question ${index + 1}`} title="Remove question">
                <SiteIcon name="trash" className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="flex flex-col gap-1">
          <label className="label" htmlFor={`${name}-prompt`}>
            Question
          </label>
          <textarea
            id={`${name}-prompt`}
            className="input min-h-20 text-lg font-semibold"
            value={q.prompt}
            maxLength={PROMPT_MAX}
            disabled={readOnly}
            placeholder="e.g. What is the capital of Nigeria?"
            onChange={(e) => onChange({ ...q, prompt: e.target.value })}
          />
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="label" htmlFor={`${name}-category`}>
              Category <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id={`${name}-category`}
              className="input"
              value={q.category ?? ""}
              maxLength={CATEGORY_MAX}
              disabled={readOnly}
              placeholder="e.g. Geography"
              onChange={(e) => onChange({ ...q, category: e.target.value || undefined })}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="label" htmlFor={`${name}-time`}>
              Time to answer
            </label>
            <Select
              id={`${name}-time`}
              value={q.seconds ? String(q.seconds) : ""}
              options={TIME_OPTIONS}
              disabled={readOnly}
              onChange={(v) => onChange({ ...q, seconds: v ? Number(v) : undefined })}
            />
          </div>
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="label">Options · pick the right one</legend>
        {q.options.map((option, i) => {
          const style = TEAM_STYLE[OPTION_SLOTS[i]];
          const right = q.answer === i;
          return (
            <div key={i} className={`flex items-center gap-3 rounded-[var(--radius-control)] border-2 p-2 ${right ? "border-success bg-success-tint" : "border-line"}`}>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-control)] ${style.fill}`} style={{ boxShadow: `0 3px 0 ${style.edge}` }}>
                <TeamShape shape={style.shape} className="h-5 w-5" label={`${style.colour} ${style.shape}`} />
              </span>
              <input
                className="input min-w-0 flex-1"
                aria-label={`Option ${i + 1}`}
                value={option}
                maxLength={OPTION_MAX}
                disabled={readOnly}
                placeholder={`Option ${i + 1}`}
                onChange={(e) => setOption(i, e.target.value)}
              />
              <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 font-display text-sm font-bold">
                <input type="radio" name={`${name}-answer`} className="h-5 w-5 accent-success" checked={right} disabled={readOnly} onChange={() => onChange({ ...q, answer: i })} />
                <span className={right ? "text-success" : "text-muted"}>{right ? "Right" : <span className="max-sm:sr-only">Right?</span>}</span>
              </label>
              {!readOnly && q.options.length > MIN_OPTIONS && (
                <button type="button" className="mode-toggle !h-9 !w-9 shrink-0" onClick={() => removeOption(i)} aria-label={`Remove option ${i + 1}`} title="Remove option">
                  <SiteIcon name="close" className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
        {!readOnly && q.options.length < MAX_OPTIONS && (
          <Button variant="ghost" size="sm" className="self-start" onClick={addOption} icon={<SiteIcon name="plus" className="h-4 w-4" />}>
            Add option
          </Button>
        )}
      </fieldset>

      <IssueList issues={issues} stripPrefix />
    </section>
  );
}
