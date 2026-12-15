"use client";

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";
import { copyText } from "./copy-text.ts";

/** How long "Copied" stays on the button before it reads "Copy prompt" again. */
const COPIED_FLASH_MS = 2500;

/** The topics and audience the host typed; every game's prompt starts from these. */
export interface AiPromptInput {
  topics: string;
  notes: string;
}

interface AiPackHelperProps {
  onImport: (text: string) => Promise<void>;
  /** The game's prompt, built from what the host typed (plus the game's own extras). */
  buildPrompt: (input: AiPromptInput) => string;
  /** The game's own options in step 1 (rounds to include, how many questions...). */
  extras?: ReactNode;
  /** Puts the game's own options back to their defaults when the form starts over. */
  onReset?: () => void;
  /** A word of caution under the copy button (e.g. the counts are estimates). */
  footnote?: ReactNode;
  /** Names the kind of pack in the summary line ("survey questions", "quiz questions"). */
  what?: string;
}

/**
 * Builds a copy-paste prompt for any AI chat assistant, then takes the
 * assistant's JSON reply and hands it to the importer. Game-neutral: each
 * game passes its prompt and its own options.
 */
export function AiPackHelper({ onImport, buildPrompt, extras, onReset, footnote, what = "a pack" }: AiPackHelperProps) {
  const [topics, setTopics] = useState("");
  const [notes, setNotes] = useState("");
  const [reply, setReply] = useState("");
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const [importing, setImporting] = useState(false);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const resetRef = useRef(onReset);
  useLayoutEffect(() => {
    resetRef.current = onReset;
  });

  // Next.js keeps this page alive (hidden) after navigating away, which would
  // bring back the open panel and whatever was typed on the next visit. When
  // the page is hidden, close the panel and start the form over.
  useLayoutEffect(() => {
    const details = detailsRef.current;
    return () => {
      if (details) details.open = false;
      setTopics("");
      setNotes("");
      setReply("");
      setCopied("idle");
      resetRef.current?.();
    };
  }, []);
  const prompt = buildPrompt({ topics, notes });

  async function copy() {
    setCopied((await copyText(prompt)) ? "copied" : "failed");
    setTimeout(() => setCopied("idle"), COPIED_FLASH_MS);
  }

  async function importReply() {
    setImporting(true);
    try {
      await onImport(reply);
    } finally {
      setImporting(false);
    }
  }

  return (
    <details ref={detailsRef} className="group rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 open:border-accent-soft sm:p-6" id="ai-helper">
      <summary className="flex cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent text-on-accent" style={{ boxShadow: "0 3px 0 var(--color-accent-edge)" }} aria-hidden="true">
          <SiteIcon name="sparkle" className="h-6 w-6" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-display text-xl font-bold">Make {what} with AI</span>
          <span className="text-sm text-muted">Get a ready-made prompt for ChatGPT, Claude, Gemini, or any chat assistant, then paste its reply here.</span>
        </span>
        <SiteIcon name="arrow" className="h-5 w-5 shrink-0 rotate-90 text-muted transition-transform group-open:-rotate-90" />
      </summary>

      <ol className="mt-6 grid gap-5 lg:grid-cols-3">
        <Step n={1} title="Pick your topics">
          <div>
            <label className="label" htmlFor="ai-topics">
              Topics
            </label>
            <input
              id="ai-topics"
              className="input"
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              placeholder="e.g. Nigerian food, school days, Christmas, 90s music"
              maxLength={300}
              aria-describedby="ai-topics-hint"
            />
            <p id="ai-topics-hint" className="mt-1 text-sm text-muted">
              Topics are comma separated.
            </p>
          </div>
          <div>
            <label className="label" htmlFor="ai-notes">
              Who&rsquo;s playing? <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="ai-notes"
              className="input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. family reunion in Lagos, kids aged 10 and up, keep it clean"
              maxLength={300}
            />
          </div>
          {extras}
        </Step>

        <Step n={2} title="Copy the prompt into your AI assistant">
          <textarea aria-label="AI prompt" readOnly className="input h-56 font-mono text-xs leading-relaxed" value={prompt} onFocus={(e) => e.currentTarget.select()} />
          <Button className="w-full" onClick={copy} icon={<SiteIcon name={copied === "copied" ? "check" : "copy"} className="h-5 w-5" />}>
            {copied === "copied" ? "Copied" : copied === "failed" ? "Couldn't copy. Select the text above and copy it." : "Copy prompt"}
          </Button>
          {footnote && <p className="text-sm text-muted">{footnote}</p>}
        </Step>

        <Step n={3} title="Paste the AI’s reply here">
          <textarea
            aria-label="AI reply or pack JSON"
            className="input h-56 font-mono text-sm"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder='Paste the whole reply. It starts with { "name": ...'
          />
          <Button
            variant="secondary"
            className="w-full"
            disabled={!reply.trim()}
            loading={importing}
            loadingLabel="Importing…"
            onClick={importReply}
            icon={<SiteIcon name="upload" className="h-5 w-5" />}
          >
            Import pack
          </Button>
          <p className="text-sm text-muted">The pack opens in the editor, where anything that needs fixing is flagged.</p>
        </Step>
      </ol>
    </details>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-3 rounded-[var(--radius-panel)] bg-surface-tint p-4">
      <h3 className="flex items-center gap-3 font-display text-base font-bold">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm text-on-brand" aria-hidden="true">
          {n}
        </span>
        {title}
      </h3>
      {children}
    </li>
  );
}
