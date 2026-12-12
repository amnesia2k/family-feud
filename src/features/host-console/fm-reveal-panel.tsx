"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button.tsx";
import { gameRules } from "@/games/survey-says/engine.ts";
import { ActionBar } from "./action-bar.tsx";
import { CARD_CLASS, type PanelProps } from "./console-types.ts";

/** Reveal step at which a response's points are on the board. */
const POINTS_SHOWN = 2;

/** Reveal a player's answers one at a time, then hand over to player 2. */
export function FmRevealPanel({ s, run }: PanelProps) {
  const fm = s.fastMoney!;
  const turn = fm.turns[fm.turn];
  const done = turn.responses.every((r) => r && r.revealStep === POINTS_SHOWN);
  const revealedTotal = (t: typeof turn) => t.responses.reduce((n, r) => n + (r && r.revealStep === POINTS_SHOWN ? r.points : 0), 0);
  const combined = revealedTotal(fm.turns[0]) + (fm.turn === 1 ? revealedTotal(fm.turns[1]) : 0);
  const [back, setBack] = useState(false);
  return (
    <>
      <section className={CARD_CLASS}>
        <h2 className="font-display text-2xl font-bold">{fm.players[fm.turn]}&apos;s answers</h2>
        <ol className="flex flex-col gap-2">
          {turn.responses.map((r, i) => (
            <li
              key={i}
              className={`flex min-h-14 items-center justify-between gap-3 rounded-[var(--radius-control)] border-2 px-3 ${r!.revealStep === POINTS_SHOWN ? "border-brand bg-brand-wash" : "border-line"}`}
            >
              <span className={r!.revealStep >= 1 ? "font-semibold" : "text-muted"}>
                {r!.text || "(no answer)"} {r!.revealStep === 0 && <span className="text-xs">· hidden</span>}
              </span>
              <span className={`font-display text-xl font-bold tabular ${r!.revealStep === POINTS_SHOWN ? "" : "text-muted"}`}>{r!.points}</span>
            </li>
          ))}
        </ol>
        {done && fm.turn === 0 && fm.p1Hidden && (
          <label className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border-2 p-3 ${back ? "border-brand bg-brand-wash" : "border-line"}`}>
            <input type="checkbox" className="mt-1 h-5 w-5 accent-brand" checked={back} onChange={(e) => setBack(e.target.checked)} />
            <span>Player 2 is back and player 1&apos;s answers are hidden.</span>
          </label>
        )}
      </section>
      <ActionBar
        hint={
          <>
            Reveal {fm.players[fm.turn]}&apos;s answers one at a time. On the board: <strong className="tabular">{combined}</strong> of {gameRules(s).fastMoneyTarget}
            {fm.won ? <span className="font-semibold text-success"> ✓ Won</span> : ""}
          </>
        }
      >
        {!done ? (
          <button type="button" className={buttonClass("primary", "lg")} onClick={() => run({ type: "fmRevealNext" })}>
            Reveal next
          </button>
        ) : fm.turn === 0 && !fm.p1Hidden ? (
          <button type="button" className={buttonClass("accent", "lg")} onClick={() => run({ type: "fmHideFirst" })}>
            Hide player 1&apos;s answers
          </button>
        ) : (
          <button type="button" className={buttonClass("primary", "lg")} disabled={!back} onClick={() => run({ type: "fmStartSecond", secondPlayerBack: true })}>
            Begin player 2
          </button>
        )}
      </ActionBar>
    </>
  );
}
