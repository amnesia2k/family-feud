"use client";

import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";
import { Select } from "@/components/ui/select.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE, type TeamSlot } from "@/components/ui/team-palette.ts";
import { ImageField } from "@/features/media/image-field.tsx";
import { IssueList } from "@/features/packs/issue-list.tsx";
import { CATEGORY_MAX, MAX_OPTIONS, MIN_OPTIONS, OPTION_MAX, PROMPT_MAX, type PointsMode, type QuestionKind, type QuizPackIssue, type QuizQuestion } from "../types.ts";
import { addOption, removeOption, setKind, setOptionImage, setOptionText, toggleAnswer } from "./question-edits.ts";

/** Options wear team slots 1 to 4 on every screen, so each has a shape as well as a colour. */
const OPTION_SLOTS: TeamSlot[] = [1, 2, 3, 4];

/** Time choices for one question; "" plays it at the room's setting. */
const TIME_OPTIONS = [
  { value: "", label: "Room's time" },
  ...[5, 10, 20, 30, 60, 90, 120].map((s) => ({ value: String(s), label: `${s} seconds` })),
];

const POINTS_OPTIONS: { value: PointsMode; label: string }[] = [
  { value: "standard", label: "Standard points" },
  { value: "double", label: "Double points" },
  { value: "none", label: "No points" },
];

const KINDS: { value: QuestionKind; label: string }[] = [
  { value: "quiz", label: "Multiple choice" },
  { value: "truefalse", label: "True or false" },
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

/** One question: its type, prompt and picture, the options with every right one ticked, its time and points. */
export function QuizQuestionCard({ index, total, q, readOnly, issues, onChange, onRemove, onMove }: QuizQuestionCardProps) {
  const name = `q-${q.id}`;
  const kind = q.kind ?? "quiz";
  const trueFalse = kind === "truefalse";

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

      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`Question ${index + 1} type`}>
        {KINDS.map((k) => {
          const on = k.value === kind;
          return (
            <button
              key={k.value}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={readOnly}
              onClick={() => onChange(setKind(q, k.value))}
              className={`min-h-11 rounded-full border-2 px-4 font-display text-sm font-bold transition-colors ${on ? "border-brand bg-brand text-on-brand" : "border-line bg-paper text-muted hover:border-brand/50"}`}
            >
              {k.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_13rem]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="label" htmlFor={`${name}-prompt`}>
              {trueFalse ? "Statement" : "Question"}
            </label>
            <textarea
              id={`${name}-prompt`}
              className="input min-h-20 text-lg font-semibold"
              value={q.prompt}
              maxLength={PROMPT_MAX}
              disabled={readOnly}
              placeholder={trueFalse ? "e.g. Lagos is the capital of Nigeria." : "e.g. What is the capital of Nigeria?"}
              onChange={(e) => onChange({ ...q, prompt: e.target.value })}
            />
          </div>
          <div className="flex flex-col gap-1">
            <p className="label">
              Picture <span className="font-normal text-muted">(optional, shown on the TV)</span>
            </p>
            <ImageField value={q.image} label="Question picture" disabled={readOnly} onChange={(image) => onChange({ ...q, image: image ?? undefined })} />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="label" htmlFor={`${name}-time`}>
              Time to answer
            </label>
            <Select id={`${name}-time`} value={q.seconds ? String(q.seconds) : ""} options={TIME_OPTIONS} disabled={readOnly} onChange={(v) => onChange({ ...q, seconds: v ? Number(v) : undefined })} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="label" htmlFor={`${name}-points`}>
              Points
            </label>
            <Select
              id={`${name}-points`}
              value={q.points ?? "standard"}
              options={POINTS_OPTIONS}
              disabled={readOnly}
              onChange={(v) => onChange({ ...q, points: v === "standard" ? undefined : v })}
            />
          </div>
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
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="label">{trueFalse ? "Which is right?" : "Answers · tick every right one"}</legend>
        {q.options.map((option, i) => {
          const style = TEAM_STYLE[OPTION_SLOTS[i]];
          const right = q.answers.includes(i);
          return (
            <div key={i} className={`flex flex-wrap items-center gap-3 rounded-[var(--radius-control)] border-2 p-2 ${right ? "border-success bg-success-tint" : "border-line"}`}>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-control)] ${style.fill}`} style={{ boxShadow: `0 3px 0 ${style.edge}` }}>
                <TeamShape shape={style.shape} className="h-5 w-5" label={`${style.colour} ${style.shape}`} />
              </span>
              {trueFalse ? (
                <span className="min-w-0 flex-1 font-display text-lg font-bold">{option}</span>
              ) : (
                <>
                  <input
                    className="input min-w-0 flex-1 basis-40"
                    aria-label={`Answer ${i + 1}`}
                    value={option}
                    maxLength={OPTION_MAX}
                    disabled={readOnly}
                    placeholder={q.optionImages?.[i] ? "Picture answer (text optional)" : `Answer ${i + 1}`}
                    onChange={(e) => onChange(setOptionText(q, i, e.target.value))}
                  />
                  <ImageField value={q.optionImages?.[i]} label={`Picture for answer ${i + 1}`} shape="square" disabled={readOnly} onChange={(image) => onChange(setOptionImage(q, i, image))} />
                </>
              )}
              <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 font-display text-sm font-bold">
                <input
                  type={trueFalse ? "radio" : "checkbox"}
                  name={`${name}-answer`}
                  className="h-5 w-5 accent-success"
                  checked={right}
                  disabled={readOnly}
                  onChange={() => onChange(toggleAnswer(q, i))}
                />
                <span className={right ? "text-success" : "text-muted"}>{right ? "Right" : <span className="max-sm:sr-only">Right?</span>}</span>
              </label>
              {!readOnly && !trueFalse && q.options.length > MIN_OPTIONS && (
                <button type="button" className="mode-toggle !h-9 !w-9 shrink-0" onClick={() => onChange(removeOption(q, i))} aria-label={`Remove answer ${i + 1}`} title="Remove answer">
                  <SiteIcon name="close" className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
        {!readOnly && !trueFalse && q.options.length < MAX_OPTIONS && (
          <Button variant="ghost" size="sm" className="self-start" onClick={() => onChange(addOption(q))} icon={<SiteIcon name="plus" className="h-4 w-4" />}>
            Add answer
          </Button>
        )}
      </fieldset>

      <IssueList issues={issues} stripPrefix />
    </section>
  );
}
