"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { SiteIcon } from "@/components/site-icon";
import { Button, buttonClass } from "@/components/ui/button.tsx";
import { SECTION_LABEL, SECTION_REQUIREMENTS, blankPack, blankQuestion, isPlayable, validatePack, type Section } from "@/games/survey-says/pack.ts";
import type { Pack, Question } from "@/games/survey-says/types.ts";
import { downloadPackJson } from "./export-pack.ts";
import { IssueList } from "./issue-list.tsx";
import { PackDetailsCard } from "./pack-details-card.tsx";
import { QuestionCard } from "./question-card.tsx";
import { SaveBar } from "./save-bar.tsx";
import { SectionHelp } from "./section-help.tsx";
import { SectionTabs } from "./section-tabs.tsx";
import { SURVEY_SAYS_ID } from "./survey-says-packs.ts";
import { usePackDraft } from "./use-pack-draft.ts";

/** How the shared draft hook saves and checks a Survey Says pack. */
const SURVEY_SAYS_DRAFT = { gameId: SURVEY_SAYS_ID, isPlayable, blank: () => blankPack() };

/** The pack builder: details, then one section of questions at a time, with a sticky save bar. */
export function PackEditor({ id }: { id: string }) {
  const { pack, builtIn, isNew, save, dirty, loadError, update, saveDraft, createAndFinish, duplicate, leaveDialog } = usePackDraft<Pack>(id, SURVEY_SAYS_DRAFT);
  const [section, setSection] = useState<Section>("main");
  const issues = useMemo(() => (pack ? validatePack(pack) : []), [pack]);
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

  const req = SECTION_REQUIREMENTS[section];
  const questions = pack[section];
  const canRemove = req.optional || questions.length > req.min;
  const packWideIssues = issues.filter((i) => i.index === undefined);

  const setQuestion = (index: number, q: Question) => update((p) => ({ ...p, [section]: p[section].map((x, i) => (i === index ? q : x)) }));
  const removeQuestion = (index: number) => update((p) => ({ ...p, [section]: p[section].filter((_, j) => j !== index) }));
  const addQuestion = () => update((p) => ({ ...p, [section]: [...p[section], blankQuestion()] }));

  return (
    <AppShell>
      {leaveDialog}
      <header className="flex flex-col gap-3">
        <Link href="/host/packs" className="flex items-center gap-1.5 self-start font-display font-bold text-muted hover:text-brand">
          <SiteIcon name="back" className="h-4 w-4" /> All packs
        </Link>
        <PageTitle
          eyebrow={builtIn ? "Built-in pack" : "Pack builder"}
          title={pack.name.trim() || "Untitled pack"}
          subtitle={builtIn ? "Built-in packs are read-only." : "Write your boards step by step. Answers rank by survey count."}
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

      <PackDetailsCard pack={pack} readOnly={builtIn} onChange={update} />

      <SectionTabs pack={pack} issues={issues} active={section} onPick={setSection} />

      <SectionHelp section={section} />

      {questions.map((q, i) => (
        <QuestionCard
          key={q.id}
          section={section}
          index={i}
          q={q}
          readOnly={builtIn}
          issues={issues.filter((x) => x.section === section && x.index === i)}
          onChange={(nq) => setQuestion(i, nq)}
          onRemove={canRemove ? () => removeQuestion(i) : undefined}
        />
      ))}

      {!builtIn && questions.length < req.max && (
        <button
          type="button"
          className="flex min-h-20 items-center justify-center gap-2 rounded-[var(--radius-sheet)] border-2 border-dashed border-line p-4 font-display text-lg font-bold text-muted transition-colors hover:border-brand hover:text-brand"
          onClick={addQuestion}
        >
          <SiteIcon name="plus" className="h-5 w-5" /> Add {SECTION_LABEL[section]} question
        </button>
      )}

      {packWideIssues.length > 0 && (
        <section className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5" aria-labelledby="pack-issues">
          <h2 id="pack-issues" className="font-display text-lg font-bold">
            Whole pack
          </h2>
          <IssueList issues={packWideIssues} />
        </section>
      )}

      {!builtIn && <SaveBar save={save} dirty={dirty} errorCount={errorCount} onSave={() => void saveDraft()} isNew={isNew} onCreate={() => void createAndFinish()} />}
    </AppShell>
  );
}
