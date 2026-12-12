"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button.tsx";
import { TimerRing } from "@/components/ui/timer-ring.tsx";
import { secondsLeft, useServerClock } from "@/features/game/clock.ts";
import { gameRules } from "@/games/survey-says/engine.ts";
import { matchAnswer } from "@/games/survey-says/pack.ts";
import type { GameState } from "@/games/survey-says/types.ts";
import { ActionBar } from "./action-bar.tsx";
import { CARD_CLASS, EYEBROW_CLASS, type Run } from "./console-types.ts";
import { QuestionCard } from "./question-card.tsx";

/** A Fast Money turn: start the clock, then record each answer as the player says it. */
export function FmTurnPanel({ s, run, serverNow }: { s: GameState; run: Run; serverNow: () => number }) {
  const fm = s.fastMoney!;
  const turn = fm.turns[fm.turn];
  const running = turn.status === "running";
  const now = useServerClock(running, serverNow);
  const total = gameRules(s).fastMoneySeconds[fm.turn];
  const left = running ? secondsLeft(turn.deadline, now) : total;
  const qi = turn.current;
  const q = s.pack.fastMoney[qi];
  const p1 = fm.turn === 1 ? fm.turns[0].responses[qi] : null;
  const [text, setText] = useState("");
  const guess = text.trim() ? matchAnswer(q, text) : null;

  async function capture(answerId?: string) {
    const ok = await run({ type: "fmCapture", question: qi, text: text.trim(), answerId: answerId ?? null });
    if (ok) setText("");
  }

  return (
    <>
      <section className={`${CARD_CLASS} !flex-row items-center justify-between`}>
        <div className="min-w-0">
          <div className={EYEBROW_CLASS}>Player {fm.turn + 1}</div>
          <div className="truncate font-display text-2xl font-bold">{fm.players[fm.turn]}</div>
        </div>
        {running ? (
          <TimerRing secondsLeft={left} totalSeconds={total} size="4.5rem" />
        ) : (
          <div className="rounded-[var(--radius-control)] bg-surface-tint px-4 py-1 font-display text-4xl font-bold tabular" role="timer">
            {left}s
          </div>
        )}
      </section>

      {turn.status === "ready" ? (
        <QuestionCard label="Question 1: start the clock as you begin reading it" text={s.pack.fastMoney[0].prompt}>
          {fm.turn === 1 && <p className="text-muted">Player 1&apos;s answers are hidden on the board.</p>}
        </QuestionCard>
      ) : (
        <QuestionCard label={`Question ${qi + 1} of 5${turn.passed[qi] ? " · passed earlier" : ""}`} text={q.prompt}>
          {p1 && p1.text && (
            <p className="rounded-[var(--radius-control)] border-2 border-accent-soft bg-accent-wash px-3 py-2 text-sm">
              Player 1 said <strong>{p1.text}</strong>. The same answer is a duplicate.
            </p>
          )}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) void capture();
            }}
          >
            <input className="input text-lg" aria-label="What they said" placeholder="Type what they said" value={text} onChange={(e) => setText(e.target.value)} autoFocus autoComplete="off" />
            <button className={buttonClass("primary", "md", "shrink-0")} disabled={!text.trim()}>
              Record
            </button>
          </form>
          {guess && <p className="text-sm font-semibold text-success">✓ Matches “{guess.label}”</p>}
          <div className="flex flex-wrap gap-2" aria-label="Survey answers">
            {q.answers.map((a) => (
              <button key={a.id} type="button" className="pill !min-h-12" onClick={() => capture(a.id)}>
                {a.label} <span className="tabular text-muted">{a.points}</span>
              </button>
            ))}
          </div>
        </QuestionCard>
      )}

      <ol className={`${CARD_CLASS} !gap-1 !p-2 text-sm`} aria-label="Answers so far">
        {turn.responses.map((r, i) => (
          <li key={i} className={`flex min-h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 ${i === qi && running ? "bg-brand-wash font-semibold" : ""}`}>
            <span className="w-6 font-display font-bold text-muted">Q{i + 1}</span>
            <span className="flex-1">{r ? r.text : turn.passed[i] ? <em className="text-muted">passed</em> : ""}</span>
          </li>
        ))}
      </ol>

      <ActionBar
        hint={
          turn.duplicateCues > 0
            ? `Duplicate cues this turn: ${turn.duplicateCues}`
            : turn.status === "ready"
              ? "Start the clock as you begin reading question 1, then ask all five without stopping."
              : "Type what they say, or tap a survey answer. Pass skips the question; passed questions come back after question 5 while time remains."
        }
      >
        {turn.status === "ready" ? (
          <button type="button" className={buttonClass("primary", "lg")} onClick={() => run({ type: "fmStartClock" })}>
            ▶ Start {total}s clock and ask question 1
          </button>
        ) : (
          <>
            <button type="button" className={buttonClass("secondary")} onClick={() => run({ type: "fmEndTurn" })}>
              End turn
            </button>
            {fm.turn === 1 && (
              <button type="button" className={buttonClass("danger")} onClick={() => run({ type: "fmDuplicate" })}>
                Duplicate
              </button>
            )}
            <button type="button" className={buttonClass("accent", "lg")} onClick={() => run({ type: "fmPass", question: qi })}>
              Pass ↷
            </button>
          </>
        )}
      </ActionBar>
    </>
  );
}
