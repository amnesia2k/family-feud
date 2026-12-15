"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { SiteIcon } from "@/components/site-icon";
import { Button, buttonClass } from "@/components/ui/button.tsx";
import { downloadPackJson } from "@/features/packs/export-pack.ts";
import { IssueList } from "@/features/packs/issue-list.tsx";
import { SaveBar } from "@/features/packs/save-bar.tsx";
import { ImageField } from "@/features/media/image-field.tsx";
import { usePackDraft } from "@/features/packs/use-pack-draft.ts";
import { blankQuestion, blankQuizPack, isQuizPackPlayable, validateQuizPack } from "../pack.ts";
import { DESCRIPTION_MAX, MAX_QUESTIONS, NAME_MAX, type QuizPack, type QuizQuestion } from "../types.ts";
import { QuizQuestionCard } from "./quiz-question-card.tsx";

/**
 * The quiz pack builder, for any game that plays quiz packs (Quiz Race now,
 * Live Trivia later): details, the questions in play order, a sticky save bar.
 */
export function QuizPackEditor({ id, gameId }: { id: string; gameId: string }) {
  const { pack, builtIn, isNew, save, dirty, loadError, update, saveDraft, createAndFinish, duplicate, leaveDialog } = usePackDraft<QuizPack>(id, { gameId, isPlayable: isQuizPackPlayable, blank: blankQuizPack });
  const issues = useMemo(() => (pack ? validateQuizPack(pack) : []), [pack]);
  const errorCount = issues.filter((i) => i.level === "error").length;

  if (loadError && !pack) {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-4 p-6">
        <p className="font-semibold text-strike">✕ {loadError}</p>
        <Link href="/host/packs" className={buttonClass("secondary")}>
          Back to packs
        </Link>
      </main>
    );
  }
  if (!pack) return <LoadingScreen label="Opening the pack" />;

  const setQuestion = (index: number, q: QuizQuestion) => update((p) => ({ ...p, questions: p.questions.map((x, i) => (i === index ? q : x)) }));
  const removeQuestion = (index: number) => update((p) => ({ ...p, questions: p.questions.filter((_, j) => j !== index) }));
  const addQuestion = () => update((p) => ({ ...p, questions: [...p.questions, blankQuestion()] }));
  const moveQuestion = (index: number, by: -1 | 1) =>
    update((p) => {
      const to = index + by;
      if (to < 0 || to >= p.questions.length) return p;
      const questions = [...p.questions];
      [questions[index], questions[to]] = [questions[to], questions[index]];
      return { ...p, questions };
    });
  const packWideIssues = issues.filter((i) => i.questionId === null);

  return (
    <AppShell>
      {leaveDialog}
      <header className="flex flex-col gap-3">
        <Link href="/host/packs" className="flex items-center gap-1.5 self-start font-display font-bold text-muted hover:text-brand">
          <SiteIcon name="back" className="h-4 w-4" /> All packs
        </Link>
        <PageTitle
          eyebrow={builtIn ? "Built-in quiz pack" : "Quiz pack builder"}
          title={pack.name.trim() || "Untitled pack"}
          subtitle={builtIn ? "Built-in packs are read-only." : "Write each question (multiple choice or true or false), mark the right answers, and add pictures if you like. Questions play in this order."}
          actions={
            <>
              <Button variant="secondary" size="sm" onClick={() => downloadPackJson(pack)} icon={<SiteIcon name="download" className="h-4 w-4" />}>
                Export JSON
              </Button>
              {builtIn && (
                <Button size="sm" onClick={duplicate} icon={<SiteIcon name="copy" className="h-4 w-4" />}>
                  Duplicate to edit
                </Button>
              )}
            </>
          }
        />
      </header>

      {builtIn && (
        <p className="flex items-start gap-3 rounded-[var(--radius-panel)] border-2 border-accent-soft bg-accent-wash p-4 text-sm">
          <SiteIcon name="info" className="mt-0.5 h-5 w-5 shrink-0 text-accent-ink" />
          Built-in packs are read-only. Duplicate this one to make your own version.
        </p>
      )}

      <section className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 sm:p-6" aria-labelledby="quiz-details">
        <h2 id="quiz-details" className="font-display text-xl font-bold">
          Pack details
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label className="label" htmlFor="qname">
              Pack name
            </label>
            <input id="qname" className="input text-lg font-semibold" value={pack.name} maxLength={NAME_MAX} disabled={builtIn} onChange={(e) => update((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="label" htmlFor="qdesc">
              Description
            </label>
            <input id="qdesc" className="input" value={pack.description} maxLength={DESCRIPTION_MAX} disabled={builtIn} onChange={(e) => update((p) => ({ ...p, description: e.target.value }))} />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <p className="label">
            Cover picture <span className="font-normal text-muted">(optional, shown on the TV while guests join)</span>
          </p>
          <ImageField value={pack.cover} label="Cover picture" disabled={builtIn} onChange={(cover) => update((p) => ({ ...p, cover: cover ?? undefined }))} />
        </div>
        <p className="text-sm text-muted">
          {pack.questions.length} of {MAX_QUESTIONS} questions
        </p>
      </section>

      {pack.questions.map((q, i) => (
        <QuizQuestionCard
          key={q.id}
          index={i}
          total={pack.questions.length}
          q={q}
          readOnly={builtIn}
          issues={issues.filter((x) => x.questionId === q.id)}
          onChange={(nq) => setQuestion(i, nq)}
          onRemove={pack.questions.length > 1 ? () => removeQuestion(i) : undefined}
          onMove={(by) => moveQuestion(i, by)}
        />
      ))}

      {!builtIn && pack.questions.length < MAX_QUESTIONS && (
        <button
          type="button"
          className="flex min-h-20 items-center justify-center gap-2 rounded-[var(--radius-sheet)] border-2 border-dashed border-line p-4 font-display text-lg font-bold text-muted transition-colors hover:border-brand hover:text-brand"
          onClick={addQuestion}
        >
          <SiteIcon name="plus" className="h-5 w-5" /> Add a question
        </button>
      )}

      {packWideIssues.length > 0 && (
        <section className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5" aria-labelledby="quiz-pack-issues">
          <h2 id="quiz-pack-issues" className="font-display text-lg font-bold">
            Whole pack
          </h2>
          <IssueList issues={packWideIssues} />
        </section>
      )}

      {!builtIn && <SaveBar save={save} dirty={dirty} errorCount={errorCount} onSave={() => void saveDraft()} isNew={isNew} onCreate={() => void createAndFinish()} />}
    </AppShell>
  );
}
