"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { finalLeader } from "@/components/display-stage.tsx";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { ScoreCounter } from "@/components/ui/score-counter.tsx";
import { TeamBadge } from "@/components/ui/team-badge.tsx";
import { DURATION, EASE } from "@/lib/motion.ts";
import { gameRules } from "@/games/survey-says/engine.ts";
import type { GameState } from "@/games/survey-says/types.ts";
import { ActionBar } from "./action-bar.tsx";
import { TEAM_SLOT, TEAMS, teamName } from "./console-types.ts";
import { fmTotal } from "./fm-total.ts";

/** Where a new Survey Says game is set up. */
const NEW_GAME_HREF = "/host/games/survey-says";

/** Reopens the results dialog after the host closed it. */
const dialogEvent = "ff:show-final";

/** Game over: reopen the results, or set up the next game. */
export function FinalPanel() {
  return (
    <ActionBar hint="Game over! The final scores are on the TV board and both phones.">
      <button type="button" className={buttonClass("secondary")} onClick={() => window.dispatchEvent(new Event(dialogEvent))}>
        <SiteIcon name="trophy" className="h-5 w-5" /> View final results
      </button>
      <Link href={NEW_GAME_HREF} className={buttonClass("primary", "lg")}>
        <SiteIcon name="plus" className="h-5 w-5" /> Create new game
      </Link>
    </ActionBar>
  );
}

/** "Game Complete!" summary, shown when the game ends and on demand after. */
export function GameOverDialog({ s }: { s: GameState }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(dialogEvent, show);
    return () => window.removeEventListener(dialogEvent, show);
  }, []);
  if (!open) return null;
  const leader = finalLeader(s);
  const fm = s.fastMoney;
  const total = fm ? fmTotal(fm.turns[0]) + fmTotal(fm.turns[1]) : 0;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="final-title">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: DURATION.pop, ease: EASE.pop }}
        className="max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl overflow-auto rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 shadow-[0_24px_60px_color-mix(in_srgb,var(--color-ink)_25%,transparent)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="final-title" className="flex items-center gap-2 font-display text-3xl font-bold">
            <SiteIcon name="trophy" className="h-8 w-8 text-accent-edge" /> Game Complete!
          </h2>
          <button type="button" className="mode-toggle" aria-label="Close" onClick={() => setOpen(false)}>
            <SiteIcon name="close" />
          </button>
        </div>
        <p className="mt-1 text-muted">
          {leader ? (
            <>
              <strong className="text-ink">{teamName(s, leader)}</strong> {s.endedEarly && !s.winner ? "were ahead when the game ended" : "won the game"}.
            </>
          ) : (
            "It's a tie!"
          )}
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {TEAMS.map((t) => {
            const won = leader === t;
            return (
              <div key={t} className={`relative flex flex-col items-start gap-3 rounded-[var(--radius-panel)] border-2 p-4 ${won ? "border-accent bg-accent-wash" : "border-line"}`}>
                {won && <SiteIcon name="crown" className="absolute top-4 right-4 h-6 w-6 text-accent-edge" />}
                <TeamBadge slot={TEAM_SLOT[t]} name={teamName(s, t)} />
                <ScoreCounter value={s.teams[t].score} className={`font-display text-5xl leading-none font-bold ${won ? "text-accent-edge" : "text-ink"}`} />
              </div>
            );
          })}
        </div>
        {fm && (
          <p className="mt-4 rounded-[var(--radius-control)] border-2 border-accent-soft bg-accent-wash p-3 text-sm">
            Fast Money <strong className="tabular">{total}</strong> of {gameRules(s).fastMoneyTarget}:{" "}
            {fm.won ? <span className="font-semibold text-success">✓ bonus won{s.prize ? `: ${s.prize}` : ""}</span> : "short of the target."}
          </p>
        )}
        <div className="mt-6 grid gap-2 border-t-2 border-line pt-5 sm:grid-cols-2">
          <button type="button" className={buttonClass("secondary")} onClick={() => setOpen(false)}>
            Close
          </button>
          <Link href={NEW_GAME_HREF} className={buttonClass("primary")}>
            <SiteIcon name="plus" className="h-5 w-5" /> Create new game
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
