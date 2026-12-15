"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { SiteIcon } from "@/components/site-icon";
import { Button, buttonClass } from "@/components/ui/button.tsx";
import { downloadPackJson } from "@/features/packs/export-pack.ts";
import { IssueList } from "@/features/packs/issue-list.tsx";
import { SaveBar } from "@/features/packs/save-bar.tsx";
import { usePackDraft } from "@/features/packs/use-pack-draft.ts";
import { blankWordPack, isWordPackPlayable, validateWordPack, wordPackDetail } from "../pack.ts";
import { DESCRIPTION_MAX, MAX_WORDS, NAME_MAX, WORD_MAX, type WordPack } from "../types.ts";

/** The word pack builder: a name, a description, and the words, one per line. */
export function WordPackEditor({ id, gameId }: { id: string; gameId: string }) {
  const { pack, builtIn, isNew, save, dirty, loadError, update, saveDraft, createAndFinish, duplicate, leaveDialog } = usePackDraft<WordPack>(id, { gameId, isPlayable: isWordPackPlayable, blank: blankWordPack });
  const issues = useMemo(() => (pack ? validateWordPack(pack) : []), [pack]);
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

  return (
    <AppShell>
      {leaveDialog}
      <header className="flex flex-col gap-3">
        <Link href="/host/packs" className="flex items-center gap-1.5 self-start font-display font-bold text-muted hover:text-brand">
          <SiteIcon name="back" className="h-4 w-4" /> All packs
        </Link>
        <PageTitle
          eyebrow={builtIn ? "Built-in word pack" : "Word pack builder"}
          title={pack.name.trim() || "Untitled pack"}
          subtitle={builtIn ? "Built-in packs are read-only." : "Write the words and phrases to describe or act out, one per line. They're shuffled at the start of every game."}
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

      <section className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 sm:p-6" aria-labelledby="word-details">
        <h2 id="word-details" className="font-display text-xl font-bold">
          Pack details
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label className="label" htmlFor="wname">
              Pack name
            </label>
            <input id="wname" className="input text-lg font-semibold" value={pack.name} maxLength={NAME_MAX} disabled={builtIn} onChange={(e) => update((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="label" htmlFor="wdesc">
              Description
            </label>
            <input id="wdesc" className="input" value={pack.description} maxLength={DESCRIPTION_MAX} disabled={builtIn} onChange={(e) => update((p) => ({ ...p, description: e.target.value }))} />
          </div>
        </div>
      </section>

      <WordsField key={pack.id} pack={pack} readOnly={builtIn} onWords={(words) => update((p) => ({ ...p, words }))} />

      {issues.length > 0 && (
        <section className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5" aria-labelledby="word-pack-issues">
          <h2 id="word-pack-issues" className="font-display text-lg font-bold">
            Before you play
          </h2>
          <IssueList issues={issues} />
        </section>
      )}

      {!builtIn && <SaveBar save={save} dirty={dirty} errorCount={errorCount} onSave={() => void saveDraft()} isNew={isNew} onCreate={() => void createAndFinish()} />}
    </AppShell>
  );
}

/** One word per line, as typed. The pack keeps the trimmed, non-empty lines, each cut to the length limit. */
function linesToWords(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim().slice(0, WORD_MAX))
    .filter(Boolean)
    .slice(0, MAX_WORDS);
}

/**
 * The words as a plain text box: quickest to type, paste a list into, or
 * tidy. It keeps its own text so a blank line being typed isn't lost.
 */
function WordsField({ pack, readOnly, onWords }: { pack: WordPack; readOnly: boolean; onWords: (words: string[]) => void }) {
  const [text, setText] = useState(() => pack.words.join("\n"));
  const lines = text.split("\n");
  const tooLong = lines.filter((l) => l.trim().length > WORD_MAX).length;
  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 sm:p-6" aria-labelledby="word-list">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="word-list" className="font-display text-xl font-bold">
          Words
        </h2>
        <p className="text-sm text-muted">
          {wordPackDetail(pack).words} different words · up to {MAX_WORDS}
        </p>
      </div>
      <label className="sr-only" htmlFor="words">
        Words, one per line
      </label>
      <textarea
        id="words"
        className="input min-h-80 font-mono text-base leading-relaxed"
        value={text}
        disabled={readOnly}
        spellCheck
        placeholder={"Jollof rice\nDancing at a wedding\nElephant"}
        onChange={(e) => {
          setText(e.target.value);
          onWords(linesToWords(e.target.value));
        }}
      />
      <p className="text-sm text-muted">One word or short phrase per line, up to {WORD_MAX} characters. Pick things people can describe and act out.</p>
      {tooLong > 0 && (
        <p className="text-sm font-semibold text-strike" role="status">
          {tooLong} line{tooLong === 1 ? " is" : "s are"} over {WORD_MAX} characters and will be cut short.
        </p>
      )}
    </section>
  );
}
