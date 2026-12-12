"use client";

import { useState } from "react";
import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { newId, rankAnswers, type PackIssue, type Section } from "@/games/survey-says/pack.ts";
import { DEFAULT_RULES, RULES } from "@/games/survey-says/rules.ts";
import type { Answer, Question } from "@/games/survey-says/types.ts";
import { AnswerRow } from "./answer-row.tsx";
import { BoardPreview } from "./board-preview.tsx";
import { IssueList } from "./issue-list.tsx";
import { SurveyMeter } from "./survey-meter.tsx";

interface QuestionCardProps {
  section: Section;
  index: number;
  q: Question;
  readOnly: boolean;
  issues: PackIssue[];
  onChange: (q: Question) => void;
  /** Missing when the section can't lose another question. */
  onRemove?: () => void;
}

/** The default multiplier a question plays at, for the "× 2 = 76" hints. */
function multiplierFor(section: Section, index: number): number {
  if (section === "main") return DEFAULT_RULES.multipliers[index] ?? DEFAULT_RULES.multipliers.at(-1)!;
  if (section === "suddenDeath") return DEFAULT_RULES.suddenDeathMultiplier;
  return 1;
}

function titleFor(section: Section, index: number): string {
  if (section === "main") return `Round ${index + 1}`;
  if (section === "suddenDeath") return `Reserve ${index + 1}`;
  return `Question ${index + 1}`;
}

/** One question: its prompt, ranked answers, survey total, issues and a board preview. */
export function QuestionCard({ section, index, q, readOnly, issues, onChange, onRemove }: QuestionCardProps) {
  const [preview, setPreview] = useState(false);
  const ranked = rankAnswers(q);
  const rankOf = new Map(ranked.map((a, i) => [a.id, i]));
  const total = q.answers.reduce((n, a) => n + (a.points || 0), 0);
  const mult = multiplierFor(section, index);
  const topTied = ranked.length > 1 && ranked[0].points === ranked[1].points;
  const errorCount = issues.filter((i) => i.level === "error").length;
  const headingId = `question-${q.id}`;

  const setAnswer = (id: string, patch: Partial<Answer>) => onChange({ ...q, answers: q.answers.map((a) => (a.id === id ? { ...a, ...patch } : a)) });

  /** Swap rank with the tied neighbour above (-1) or below (+1). */
  const moveTie = (id: string, dir: -1 | 1) => {
    const r = rankOf.get(id)!;
    const neighbour = ranked[r + dir];
    if (!neighbour || neighbour.points !== ranked[r].points) return;
    const i = q.answers.findIndex((a) => a.id === id);
    const j = q.answers.findIndex((a) => a.id === neighbour.id);
    const next = [...q.answers];
    [next[i], next[j]] = [next[j], next[i]];
    onChange({ ...q, answers: next, designatedTopId: q.designatedTopId });
  };

  return (
    <section
      className={`flex flex-col gap-5 rounded-[var(--radius-sheet)] border-2 bg-paper p-5 sm:p-6 ${errorCount ? "border-strike" : "border-line"}`}
      aria-labelledby={headingId}
    >
      <header className="flex flex-wrap items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand font-display text-lg font-bold text-on-brand" style={{ boxShadow: "0 3px 0 var(--color-brand-edge)" }} aria-hidden="true">
          {index + 1}
        </span>
        <h3 id={headingId} className="font-display text-xl font-bold">
          {titleFor(section, index)}
        </h3>
        <span className="flex flex-wrap gap-1.5">
          {mult > 1 && <Chip tone="brand">{mult}× points</Chip>}
          {errorCount > 0 ? (
            <Chip tone="strike" icon={<SiteIcon name="alert" className="h-3.5 w-3.5" />}>
              {errorCount} issue{errorCount === 1 ? "" : "s"}
            </Chip>
          ) : (
            q.prompt.trim() && (
              <Chip tone="success" icon={<SiteIcon name="check" className="h-3.5 w-3.5" />}>
                Looks good
              </Chip>
            )
          )}
        </span>
        {onRemove && !readOnly && (
          <Button variant="ghost" size="sm" className="ml-auto !text-strike" onClick={onRemove} icon={<SiteIcon name="trash" className="h-4 w-4" />}>
            Remove question
          </Button>
        )}
      </header>

      <div>
        <label className="label" htmlFor={`prompt-${q.id}`}>
          Question
        </label>
        <textarea
          id={`prompt-${q.id}`}
          className="input min-h-20 font-display text-lg font-semibold"
          placeholder="Name something…"
          value={q.prompt}
          disabled={readOnly}
          onChange={(e) => onChange({ ...q, prompt: e.target.value })}
        />
      </div>

      {q.answers.length > 0 && (
        <p id={`guide-${q.id}`} className="rounded-[var(--radius-control)] bg-surface-tint p-3 text-sm">
          Survey {RULES.surveySize} people. Each person who gave an answer adds one point to it. If 38 people said &ldquo;Rice,&rdquo; enter 38. Higher counts rank first.
        </p>
      )}

      <ol className="flex flex-col gap-3" aria-label="Answers">
        {q.answers.map((a, i) => {
          const r = rankOf.get(a.id)!;
          return (
            <AnswerRow
              key={a.id}
              answer={a}
              rank={r}
              first={i === 0}
              questionId={q.id}
              section={section}
              multiplier={mult}
              readOnly={readOnly}
              tiedUp={r > 0 && ranked[r - 1].points === a.points}
              tiedDown={r < ranked.length - 1 && ranked[r + 1].points === a.points}
              canDesignateTop={section === "suddenDeath" && topTied && r <= 1 && a.points === ranked[0].points}
              designatedTop={q.designatedTopId === a.id}
              onPatch={(patch) => setAnswer(a.id, patch)}
              onRemove={() => onChange({ ...q, answers: q.answers.filter((x) => x.id !== a.id) })}
              onMoveTie={(dir) => moveTie(a.id, dir)}
              onDesignateTop={() => onChange({ ...q, designatedTopId: a.id })}
            />
          );
        })}
      </ol>

      {!readOnly && (
        <Button
          variant="secondary"
          disabled={q.answers.length >= RULES.maxAnswers}
          onClick={() => onChange({ ...q, answers: [...q.answers, { id: newId("a"), label: "", points: 0, aliases: [] }] })}
          icon={<SiteIcon name="plus" className="h-5 w-5" />}
        >
          Add answer ({q.answers.length} of {RULES.maxAnswers})
        </Button>
      )}

      <SurveyMeter total={total} />

      <IssueList issues={issues} stripPrefix />

      <div className="flex flex-col gap-3 border-t-2 border-line pt-4">
        <Button variant="ghost" className="self-start" onClick={() => setPreview((p) => !p)} aria-expanded={preview} icon={<SiteIcon name={preview ? "close" : "tv"} className="h-5 w-5" />}>
          {preview ? "Hide board preview" : "Preview board"}
        </Button>
        {preview && <BoardPreview prompt={q.prompt} ranked={ranked} multiplier={mult} />}
      </div>
    </section>
  );
}
