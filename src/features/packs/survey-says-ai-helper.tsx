"use client";

import { useState } from "react";
import { buildAiPackPrompt } from "@/games/survey-says/ai-prompt.ts";
import { AiPackHelper } from "./ai-pack-helper.tsx";

/** The AI helper for Survey Says: topics plus which optional rounds to write. */
export function SurveySaysAiHelper({ onImport }: { onImport: (text: string) => Promise<void> }) {
  const [withSd, setWithSd] = useState(true);
  const [withFm, setWithFm] = useState(true);
  return (
    <AiPackHelper
      onImport={onImport}
      buildPrompt={({ topics, notes }) => buildAiPackPrompt({ topics, notes, suddenDeath: withSd, fastMoney: withFm })}
      onReset={() => {
        setWithSd(true);
        setWithFm(true);
      }}
      footnote={<>The counts are the AI&rsquo;s best estimate, not a survey you ran, so the pack is marked &ldquo;Practice counts&rdquo;. Check the answers before game night.</>}
      extras={
        <fieldset className="flex flex-col gap-1">
          <legend className="label">
            Optional rounds <span className="font-normal text-muted">(10 main questions are always included)</span>
          </legend>
          <label className="flex min-h-11 items-start gap-3">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-brand" checked={withSd} onChange={(e) => setWithSd(e.target.checked)} />
            <span className="text-sm">
              <strong>Sudden Death.</strong> Tie-breakers if nobody reaches the target. Without them, the moderator writes one on the spot if it&rsquo;s needed.
            </span>
          </label>
          <label className="flex min-h-11 items-start gap-3">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-brand" checked={withFm} onChange={(e) => setWithFm(e.target.checked)} />
            <span className="text-sm">
              <strong>Fast Money.</strong> The bonus round for the winning team. Without it, the game ends when a team wins.
            </span>
          </label>
        </fieldset>
      }
    />
  );
}
