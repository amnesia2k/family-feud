"use client";

import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE, type TeamSlot } from "@/components/ui/team-palette.ts";
import { TimerRing } from "@/components/ui/timer-ring.tsx";
import { useServerClock } from "@/features/game/clock.ts";
import { secondsLeft } from "@/platform/deadline.ts";
import type { Mode } from "../types.ts";
import type { TeamRow } from "../views.ts";

export { PlayerFace } from "@/features/game/player-face.tsx";

/** A team's palette slot: teams are numbered 1 to 4, the same as the palette. */
export function teamSlot(team: number): TeamSlot {
  return (team >= 1 && team <= 8 ? team : 1) as TeamSlot;
}

/** A team's palette style: slot 1 to 4, each a colour and a shape. */
export function teamStyle(team: number) {
  return TEAM_STYLE[teamSlot(team)];
}

/** "Blue team", said and shown the same everywhere. */
export function teamName(team: number): string {
  return `${teamStyle(team).colour} team`;
}

/** What the clue giver does, by mode: said on the TV, the phones and the rules. */
export const MODE_COPY: Record<Mode, { name: string; giver: string; rule: string }> = {
  describe: { name: "Describe", giver: "Describe it", rule: "Talk around the word. Don't say it, or any part of it." },
  charades: { name: "Charades", giver: "Act it out", rule: "No talking, no mouthing, no pointing at things in the room." },
};

/** A team's shape on its colour. */
export function TeamMark({ team, className = "h-8 w-8" }: { team: number; className?: string }) {
  const style = teamStyle(team);
  return (
    <span className={`grid shrink-0 place-items-center rounded-full ${style.fill} ${className}`} style={{ boxShadow: `0 2px 0 ${style.edge}` }}>
      <TeamShape shape={style.shape} className="h-[60%] w-[60%]" label={teamName(team)} />
    </span>
  );
}

/** The turn's countdown, drawn from the server deadline (never ticked on the server). */
export function TurnClock({ deadline, total, serverNow, size }: { deadline: number | null; total: number; serverNow: () => number; size?: string }) {
  const now = useServerClock(deadline !== null, serverNow);
  return <TimerRing secondsLeft={secondsLeft(deadline, now)} totalSeconds={total} size={size} />;
}

/** Teams best first, for standings and the final scores. */
export function byRank(teams: TeamRow[]): TeamRow[] {
  return [...teams].sort((a, b) => a.rank - b.rank || a.team - b.team);
}

/** "Blue team wins!", or the tie. */
export function winnerLine(teams: TeamRow[]): string {
  const top = teams.filter((t) => t.rank === 1);
  if (top.length === 0) return "";
  if (top.length > 1) return `It's a tie: ${top.map((t) => teamName(t.team)).join(" and ")}!`;
  return `${teamName(top[0].team)} wins!`;
}

/** "3 passes left", "No passing", or nothing when passes are unlimited. */
export function passesLine(passes: number, limit: number | null): string | null {
  if (limit === null) return null;
  if (limit === 0) return "No passing";
  const left = Math.max(0, limit - passes);
  return `${left} pass${left === 1 ? "" : "es"} left`;
}
