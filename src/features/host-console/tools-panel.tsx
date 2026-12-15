"use client";

import { useState } from "react";
import { SiteIcon } from "@/components/site-icon";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { gameRules } from "@/games/survey-says/engine.ts";
import type { TeamId } from "@/games/survey-says/types.ts";
import { TEAM_SLOT, TEAMS, teamName, type PanelProps } from "./console-types.ts";

/** Rarely needed fixes, folded away: rename a team, correct a score, read the log. */
export function ToolsPanel({ s, run }: PanelProps) {
  const [delta, setDelta] = useState<Record<TeamId, string>>({ A: "", B: "" });
  const [names, setNames] = useState<Record<TeamId, string>>({ A: "", B: "" });
  const rules = gameRules(s);
  return (
    <details id="tools" className="group scroll-mt-40 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-4 sm:p-6">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-display text-lg font-bold">
        <span className="flex items-center gap-2">
          <SiteIcon name="edit" className="h-5 w-5" /> Host tools
        </span>
        <SiteIcon name="arrow" className="h-5 w-5 rotate-90 text-muted transition-transform group-open:-rotate-90" />
      </summary>
      <div className="mt-4 flex flex-col gap-5">
        <div>
          <div className="label">Rename a team</div>
          <p className="mb-2 text-sm text-muted">For typos or names that don&apos;t suit the room.</p>
          {TEAMS.filter((t) => s.teams[t].named !== false).map((t) => (
            <form
              key={t}
              className="mb-2 flex flex-wrap items-center gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!names[t].trim()) return;
                if (await run({ type: "renameTeam", team: t, name: names[t] })) setNames({ ...names, [t]: "" });
              }}
            >
              <TeamMark team={t} />
              <input
                className="input"
                aria-label={`New name for ${teamName(s, t)}`}
                placeholder={teamName(s, t)}
                maxLength={30}
                value={names[t]}
                onChange={(e) => setNames({ ...names, [t]: e.target.value })}
              />
              <button className="pill shrink-0" disabled={!names[t].trim()}>
                Rename
              </button>
            </form>
          ))}
        </div>
        <div>
          <div className="label">Score correction</div>
          {TEAMS.map((t) => (
            <form
              key={t}
              className="mb-2 flex items-center gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const n = Number.parseInt(delta[t], 10);
                if (!Number.isFinite(n) || n === 0) return;
                if (await run({ type: "adjustScore", team: t, delta: n })) setDelta({ ...delta, [t]: "" });
              }}
            >
              <TeamMark team={t} />
              <span className="min-w-0 flex-1 basis-24 truncate text-sm font-semibold sm:w-24 sm:flex-none sm:basis-auto">{teamName(s, t)}</span>
              <input
                className="input min-w-0 flex-1 basis-40"
                inputMode="numeric"
                aria-label={`Points to add for ${teamName(s, t)}`}
                placeholder="+10 or -10"
                value={delta[t]}
                onChange={(e) => setDelta({ ...delta, [t]: e.target.value })}
              />
              <button className="pill shrink-0">Apply</button>
            </form>
          ))}
        </div>
        <div>
          <div className="label">Game log</div>
          <ol className="max-h-56 overflow-auto rounded-[var(--radius-control)] bg-surface-tint p-3 text-sm text-muted">
            {[...s.log].reverse().map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ol>
        </div>
        <p className="text-sm text-muted">
          Rules: boards {rules.multipliers.join("×, ")}×. Target {rules.target}
          {rules.canPlayOnAfterTarget ? " (play on allowed)" : ""}. Sudden Death awards No. 1 ×{rules.suddenDeathMultiplier}. Fast Money {rules.fastMoneySeconds.join("/")}s, {rules.fastMoneyTarget}+ wins.
        </p>
      </div>
    </details>
  );
}

/** The team's shape in its colour, marking which row is whose. */
function TeamMark({ team }: { team: TeamId }) {
  const style = TEAM_STYLE[TEAM_SLOT[team]];
  return <TeamShape shape={style.shape} className={`h-5 w-5 shrink-0 ${style.text}`} label={`${style.colour} ${style.shape}`} />;
}
