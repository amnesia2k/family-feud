"use client";

import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE, type TeamSlot } from "@/components/ui/team-palette.ts";
import type { PointsMode } from "@/games/quiz/types.ts";
import { TimerRing } from "@/components/ui/timer-ring.tsx";
import { useServerClock } from "@/features/game/clock.ts";
import { secondsLeft } from "@/platform/deadline.ts";

export { PlayerFace } from "@/features/game/player-face.tsx";

/**
 * Each option's colour and shape, by position: the TV and the phones use the
 * same pair, so a guest can match "the blue triangle" without reading. Taken
 * from the team palette, so every option has a shape as well as a colour.
 */
export const OPTION_SLOTS: readonly TeamSlot[] = [1, 2, 3, 4];

export function optionStyle(index: number) {
  return TEAM_STYLE[OPTION_SLOTS[index] ?? 1];
}

/** The option's shape on a solid tile of its colour. */
export function OptionMark({ index, className = "h-8 w-8", iconClassName = "h-5 w-5" }: { index: number; className?: string; iconClassName?: string }) {
  const style = optionStyle(index);
  return (
    <span className={`grid shrink-0 place-items-center rounded-[var(--radius-control)] ${style.fill} ${className}`} style={{ boxShadow: `0 3px 0 ${style.edge}` }}>
      <TeamShape shape={style.shape} className={iconClassName} label={`${style.colour} ${style.shape}`} />
    </span>
  );
}

/** A team's palette style (team mode): slot 1 to 8, each a colour and a shape. */
export function teamStyle(team: number) {
  return TEAM_STYLE[(team >= 1 && team <= 8 ? team : 1) as TeamSlot];
}

/** "Blue team", said and shown the same everywhere. */
export function teamName(team: number): string {
  return `${teamStyle(team).colour} team`;
}

/** The badge for a question worth more or nothing; null for a standard one. */
export const POINTS_BADGE: Record<PointsMode, string | null> = { standard: null, double: "Double points", none: "No points" };

/** Seconds since the question went up, while it is still being read. */
function readingLeft(opensAt: number | null, now: number): number {
  return opensAt !== null && now < opensAt ? secondsLeft(opensAt, now) : 0;
}

/**
 * Whether the options are open yet, as a live value: the question shows first
 * and answers open at `opensAt` (server time).
 */
export function useOptionsOpen(opensAt: number | null, deadline: number | null, serverNow: () => number): { open: boolean; reading: number; now: number } {
  const now = useServerClock(deadline !== null, serverNow);
  const reading = readingLeft(opensAt, now);
  return { open: opensAt !== null && now >= opensAt, reading, now };
}

/** The answer clock: "Get ready" while the question is read, then a countdown ring. */
export function QuizClock({ opensAt, deadline, total, serverNow, size, tone = "paper" }: { opensAt: number | null; deadline: number | null; total: number; serverNow: () => number; size: string; tone?: "paper" | "scene" }) {
  const { open, reading, now } = useOptionsOpen(opensAt, deadline, serverNow);
  if (!open && deadline !== null) {
    return (
      <span
        className={`grid shrink-0 place-items-center rounded-full font-display font-bold ${tone === "scene" ? "bg-on-scene/10 text-on-scene" : "bg-surface-tint text-ink"}`}
        style={{ width: size, height: size, fontSize: `calc(${size} * 0.36)` }}
        role="timer"
        aria-label={`Answers open in ${reading}`}
      >
        {reading}
      </span>
    );
  }
  return <TimerRing secondsLeft={secondsLeft(deadline, now)} totalSeconds={total} size={size} />;
}

/** "1st", "2nd", "3rd", "4th"… for standings read out loud. */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
}
