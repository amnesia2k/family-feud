"use client";

import Link from "next/link";
import { SiteIcon } from "@/components/site-icon";
import { TeamBadge } from "@/components/ui/team-badge.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import type { HostView } from "@/games/survey-says/views.ts";
import { TEAM_SLOT, teamName, type Run } from "./console-types.ts";
import { HeaderMenu } from "./header-menu.tsx";
import { activeTeam, phaseIcon, phaseLabel, roundLabel } from "./phase-label.ts";

/**
 * The sticky top of the console: where the show is, the live scoreboard, and
 * the TV, invite and menu buttons. Compact, so a phone keeps room for the board.
 */
export function ConsoleHeader({ view, online, run }: { view: HostView; online: boolean; run: Run }) {
  const s = view.state;
  const round = roundLabel(s);
  const active = activeTeam(s);
  return (
    <header className="sticky top-0 z-30 border-b-2 border-line bg-paper/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-2.5 px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-1.5 min-[360px]:gap-2">
          <Link href="/host" className="mode-toggle shrink-0 max-sm:!hidden" aria-label="Your games" title="Your games">
            <SiteIcon name="back" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-1.5 truncate font-display text-lg leading-tight font-bold sm:text-xl">
              <SiteIcon name={phaseIcon(s)} className={`h-5 w-5 shrink-0 ${s.stage === "final" ? "text-accent-edge" : "text-brand"}`} />
              <span className="truncate">{phaseLabel(s)}</span>
            </h1>
            <p className="truncate text-xs text-muted">
              {s.pack.name}
              {round && <> · {round}</>} ·{" "}
              <span className={`font-semibold ${online ? "text-success" : "text-strike"}`}>{online ? "● Live" : "↻ Offline"}</span>
            </p>
          </div>
          <a href="#invite" className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] bg-accent px-2.5 font-display font-bold text-on-accent" style={{ boxShadow: "0 3px 0 var(--color-accent-edge)" }} aria-label={`Invite: room code ${s.code}`}>
            <SiteIcon name="qr" className="h-5 w-5 max-[359px]:hidden" />
            <span className="font-mono tracking-wider max-[359px]:tracking-normal">{s.code}</span>
          </a>
          <a href={`/display/${s.roomId}`} target="_blank" rel="noopener" className="mode-toggle shrink-0 max-sm:!hidden" aria-label="Open TV board" title="Open TV board">
            <SiteIcon name="tv" />
          </a>
          <ModeToggle />
          <HeaderMenu s={s} run={run} />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2" role="group" aria-label="Scores">
          <span className="flex min-w-0 justify-start">
            <TeamBadge slot={TEAM_SLOT.A} name={teamName(s, "A")} score={s.teams.A.score} active={active === "A"} />
          </span>
          <span className="font-display text-sm font-bold text-muted">vs</span>
          <span className="flex min-w-0 justify-end">
            <TeamBadge slot={TEAM_SLOT.B} name={teamName(s, "B")} score={s.teams.B.score} active={active === "B"} />
          </span>
        </div>
      </div>
    </header>
  );
}
