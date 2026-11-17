"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { SiteIcon } from "@/components/site-icon";
import { buildAiPackPrompt } from "@/shared/ai-prompt.ts";
import { RULES } from "@/shared/rules.ts";

/**
 * Builds a copy-paste prompt for any AI chat assistant, then takes the
 * assistant's JSON reply and hands it to the importer.
 */
export function AiPackHelper({ onImport }: { onImport: (text: string) => Promise<void> }) {
  const [topics, setTopics] = useState("");
  const [notes, setNotes] = useState("");
  const [withSd, setWithSd] = useState(true);
  const [withFm, setWithFm] = useState(true);
  const [reply, setReply] = useState("");
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const [importing, setImporting] = useState(false);
  const detailsRef = useRef<HTMLDetailsElement>(null);

  // Next.js keeps this page alive (hidden) after navigating away, which would
  // leave the panel open on the next visit. Close it when the page is hidden.
  useLayoutEffect(() => {
    const details = detailsRef.current;
    return () => {
      if (details) details.open = false;
    };
  }, []);
  const prompt = buildAiPackPrompt({ topics, notes, suddenDeath: withSd, fastMoney: withFm });

  async function copy() {
    setCopied((await copyText(prompt)) ? "copied" : "failed");
    setTimeout(() => setCopied("idle"), 2500);
  }

  return (
    <details ref={detailsRef} className="panel panel-warm" id="ai-helper">
      <summary className="flex cursor-pointer list-none items-center gap-3">
        <span className="panel-icon panel-icon-gold !h-11 !w-11" aria-hidden="true">
          <SiteIcon name="sparkle" className="!h-5 !w-5" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="panel-heading-sm">Make a pack with AI</span>
          <span className="text-sm text-muted">Get a ready-made prompt for ChatGPT, Claude, Gemini, or any chat assistant, then paste its reply here.</span>
        </span>
      </summary>

      <ol className="mt-5 flex flex-col gap-6">
        <li className="flex flex-col gap-3">
          <Step n={1} title="Pick your topics" />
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
          <fieldset className="flex flex-col gap-1">
            <legend className="label">
              Optional rounds <span className="font-normal text-muted">(the 4 main rounds are always included)</span>
            </legend>
            <label className="flex min-h-11 items-start gap-3">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-royal" checked={withSd} onChange={(e) => setWithSd(e.target.checked)} />
              <span className="text-sm">
                <strong>Sudden Death.</strong> Tie-breakers if nobody reaches {RULES.target}. Without them, the moderator writes one on the spot if it&rsquo;s needed.
              </span>
            </label>
            <label className="flex min-h-11 items-start gap-3">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-royal" checked={withFm} onChange={(e) => setWithFm(e.target.checked)} />
              <span className="text-sm">
                <strong>Fast Money.</strong> The bonus round for the winning team. Without it, the game ends when a team wins.
              </span>
            </label>
          </fieldset>
        </li>

        <li className="flex flex-col gap-3">
          <Step n={2} title="Copy the prompt and paste it into your AI assistant" />
          <textarea aria-label="AI prompt" readOnly className="input h-56 font-mono text-xs leading-relaxed" value={prompt} onFocus={(e) => e.currentTarget.select()} />
          <button className="btn-primary w-full" onClick={copy}>
            <SiteIcon name={copied === "copied" ? "check" : "copy"} className="h-5 w-5" />
            {copied === "copied" ? "Copied" : copied === "failed" ? "Couldn't copy. Select the text above and copy it." : "Copy prompt"}
          </button>
          <p className="text-sm text-muted">
            The counts are the AI&rsquo;s best estimate, not a survey you ran, so the pack is marked &ldquo;Practice counts&rdquo;. Check the answers before game night.
          </p>
        </li>

        <li className="flex flex-col gap-3">
          <Step n={3} title="Paste the AI’s reply here" />
          <textarea
            aria-label="AI reply or pack JSON"
            className="input h-40 font-mono text-sm"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder='Paste the whole reply. It starts with { "name": ...'
          />
          <button
            className="btn-secondary w-full"
            disabled={!reply.trim() || importing}
            onClick={async () => {
              setImporting(true);
              try {
                await onImport(reply);
              } finally {
                setImporting(false);
              }
            }}
          >
            <SiteIcon name="upload" className="h-5 w-5" /> {importing ? "Importing…" : "Import pack"}
          </button>
          <p className="text-sm text-muted">The pack opens in the editor, where anything that needs fixing is flagged.</p>
        </li>
      </ol>
    </details>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <h3 className="flex items-center gap-3 font-display text-base font-semibold">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-royal text-sm text-white" aria-hidden="true">
        {n}
      </span>
      {title}
    </h3>
  );
}

/** Clipboard API where available; falls back for plain-HTTP LAN pages. */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}
