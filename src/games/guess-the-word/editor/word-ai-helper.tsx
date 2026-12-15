"use client";

import { useState } from "react";
import { AiPackHelper } from "@/features/packs/ai-pack-helper.tsx";
import { AI_WORD_DEFAULT_SIZE, AI_WORD_SIZES, buildWordAiPrompt, type AiWordSize } from "../ai-prompt.ts";

/** The AI helper for word packs: topics and how many words. */
export function WordAiHelper({ onImport }: { onImport: (text: string) => Promise<void> }) {
  const [count, setCount] = useState<AiWordSize>(AI_WORD_DEFAULT_SIZE);
  return (
    <AiPackHelper
      what="a word pack"
      onImport={onImport}
      buildPrompt={({ topics, notes }) => buildWordAiPrompt({ topics, notes, count })}
      onReset={() => setCount(AI_WORD_DEFAULT_SIZE)}
      footnote="Read through the words before game night: drop any your crowd won't know."
      extras={
        <fieldset className="flex flex-col gap-2">
          <legend className="label">How many words</legend>
          <div className="flex flex-wrap gap-2">
            {AI_WORD_SIZES.map((n) => (
              <label key={n} className={`flex min-h-10 cursor-pointer items-center rounded-full border-2 px-4 font-display text-sm font-bold has-[:focus-visible]:outline-2 ${count === n ? "border-brand bg-brand text-on-brand" : "border-line bg-paper"}`}>
                <input type="radio" name="ai-word-count" className="sr-only" checked={count === n} onChange={() => setCount(n)} />
                {n}
              </label>
            ))}
          </div>
        </fieldset>
      }
    />
  );
}
