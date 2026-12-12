"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button.tsx";
import { gameRules } from "@/games/survey-says/engine.ts";
import { ActionBar } from "./action-bar.tsx";
import { CARD_CLASS, EYEBROW_CLASS, type PanelProps } from "./console-types.ts";
import { TeamTag } from "./team-tag.tsx";

/** Fast Money setup: name both players and send player 2 out of the room. */
export function FmSetupPanel({ s, run }: PanelProps) {
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [away, setAway] = useState(false);
  const rules = gameRules(s);
  return (
    <>
      <section className={CARD_CLASS}>
        <div>
          <div className={EYEBROW_CLASS}>The finale</div>
          <h2 className="font-display text-2xl leading-tight font-bold sm:text-[28px]">
            Fast Money: <TeamTag s={s} team={s.winner!} />
          </h2>
        </div>
        <p className="text-muted">
          Player 1 gets {rules.fastMoneySeconds[0]} seconds, player 2 gets {rules.fastMoneySeconds[1]}. Same five questions. {rules.fastMoneyTarget}+ combined wins.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="p1">
              Player 1
            </label>
            <input id="p1" className="input" value={p1} onChange={(e) => setP1(e.target.value)} maxLength={40} />
          </div>
          <div>
            <label className="label" htmlFor="p2">
              Player 2
            </label>
            <input id="p2" className="input" value={p2} onChange={(e) => setP2(e.target.value)} maxLength={40} />
          </div>
        </div>
        <label className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border-2 p-3 ${away ? "border-brand bg-brand-wash" : "border-line"}`}>
          <input type="checkbox" className="mt-1 h-5 w-5 accent-brand" checked={away} onChange={(e) => setAway(e.target.checked)} />
          <span>Player 2 is out of hearing range and cannot see the board.</span>
        </label>
      </section>
      <ActionBar hint="Enter both players, send player 2 out of the room, then begin.">
        <button
          type="button"
          className={buttonClass("primary", "lg")}
          disabled={!p1.trim() || !p2.trim() || !away}
          onClick={() => run({ type: "fmBegin", players: [p1.trim(), p2.trim()], secondPlayerAway: true })}
        >
          Begin player 1
        </button>
      </ActionBar>
    </>
  );
}
