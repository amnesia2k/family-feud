"use client";

import { useState } from "react";
import { AiPackHelper } from "@/features/packs/ai-pack-helper.tsx";
import { AI_QUIZ_DEFAULT_SIZE, AI_QUIZ_LEVELS, AI_QUIZ_SIZES, buildQuizAiPrompt, type AiQuizLevel, type AiQuizSize } from "../ai-prompt.ts";

const LEVEL_LABEL: Record<AiQuizLevel, string> = { easy: "Easy", mixed: "Mixed", hard: "Hard" };

/** The AI helper for quiz packs: topics, how many questions, how hard. */
export function QuizAiHelper({ onImport }: { onImport: (text: string) => Promise<void> }) {
  const [count, setCount] = useState<AiQuizSize>(AI_QUIZ_DEFAULT_SIZE);
  const [level, setLevel] = useState<AiQuizLevel>("mixed");
  return (
    <AiPackHelper
      what="a quiz pack"
      onImport={onImport}
      buildPrompt={({ topics, notes }) => buildQuizAiPrompt({ topics, notes, count, level })}
      onReset={() => {
        setCount(AI_QUIZ_DEFAULT_SIZE);
        setLevel("mixed");
      }}
      footnote="AI assistants sometimes get facts wrong. Read through the answers before game night."
      extras={
        <>
          <fieldset className="flex flex-col gap-2">
            <legend className="label">How many questions</legend>
            <div className="flex flex-wrap gap-2">
              {AI_QUIZ_SIZES.map((n) => (
                <label key={n} className={`flex min-h-10 cursor-pointer items-center rounded-full border-2 px-4 font-display text-sm font-bold has-[:focus-visible]:outline-2 ${count === n ? "border-brand bg-brand text-on-brand" : "border-line bg-paper"}`}>
                  <input type="radio" name="ai-quiz-count" className="sr-only" checked={count === n} onChange={() => setCount(n)} />
                  {n}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="flex flex-col gap-2">
            <legend className="label">How hard</legend>
            <div className="flex flex-wrap gap-2">
              {AI_QUIZ_LEVELS.map((l) => (
                <label key={l} className={`flex min-h-10 cursor-pointer items-center rounded-full border-2 px-4 font-display text-sm font-bold has-[:focus-visible]:outline-2 ${level === l ? "border-brand bg-brand text-on-brand" : "border-line bg-paper"}`}>
                  <input type="radio" name="ai-quiz-level" className="sr-only" checked={level === l} onChange={() => setLevel(l)} />
                  {LEVEL_LABEL[l]}
                </label>
              ))}
            </div>
          </fieldset>
        </>
      }
    />
  );
}
