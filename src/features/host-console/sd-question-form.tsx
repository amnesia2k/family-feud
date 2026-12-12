"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button.tsx";
import { RULES } from "@/games/survey-says/rules.ts";
import { CARD_CLASS, EYEBROW_CLASS, type Run } from "./console-types.ts";

/** Writes a Sudden Death question on the spot when the prepared ones run out. */
export function SdQuestionForm({ run }: { run: Run }) {
  const [prompt, setPrompt] = useState("");
  const [label, setLabel] = useState("");
  const [points, setPoints] = useState("");
  const [aliases, setAliases] = useState("");
  const count = Number.parseInt(points, 10);
  const ready = prompt.trim() && label.trim() && count >= 1 && count <= RULES.surveySize;
  return (
    <form
      className={CARD_CLASS}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ready) return;
        const ok = await run({
          type: "sdAddQuestion",
          prompt: prompt.trim(),
          answer: {
            label: label.trim(),
            points: count,
            aliases: aliases
              .split(",")
              .map((a) => a.trim())
              .filter(Boolean),
          },
        });
        if (ok) {
          setPrompt("");
          setLabel("");
          setPoints("");
          setAliases("");
        }
      }}
    >
      <div>
        <div className={EYEBROW_CLASS}>New Sudden Death question</div>
        <p className="text-sm text-muted">Only you see this. Players see the question once you add it; the answer stays hidden until a team names it.</p>
      </div>
      <div>
        <label className="label" htmlFor="sd-prompt">
          Question
        </label>
        <textarea id="sd-prompt" className="input" rows={2} maxLength={300} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Name something…" />
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <div>
          <label className="label" htmlFor="sd-label">
            No. 1 answer
          </label>
          <input id="sd-label" className="input" maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} autoComplete="off" />
        </div>
        <div>
          <label className="label" htmlFor="sd-points">
            Its count
          </label>
          <input id="sd-points" className="input" inputMode="numeric" value={points} onChange={(e) => setPoints(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="1–100" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="sd-aliases">
          Also accept <span className="font-normal text-muted">(optional, comma separated)</span>
        </label>
        <input id="sd-aliases" className="input" value={aliases} onChange={(e) => setAliases(e.target.value)} autoComplete="off" />
      </div>
      <button className={buttonClass("primary", "lg")} disabled={!ready}>
        Add question and continue
      </button>
    </form>
  );
}
