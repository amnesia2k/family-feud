"use client";

import { Avatar } from "@/components/ui/avatar.tsx";
import { TeamAvatarGlyph } from "@/components/ui/team-avatar.tsx";
import { TimerRing } from "@/components/ui/timer-ring.tsx";
import { useServerClock } from "@/features/game/clock.ts";
import { secondsLeft } from "@/platform/deadline.ts";

/** Option letters, so the board and phones can say "B" across the room. */
export const LETTERS = ["A", "B", "C", "D"] as const;

/** A player's picked avatar, or their initials until they pick one. */
export function PlayerFace({ name, avatar, seed, className = "h-11 w-11 text-2xl" }: { name: string; avatar: string | null; seed: string; className?: string }) {
  if (!avatar) return <Avatar name={name} seed={seed} size="md" />;
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-full bg-surface-tint ${className}`} role="img" aria-label={name}>
      <TeamAvatarGlyph avatar={avatar} />
    </span>
  );
}

/** The voting countdown, drawn from the server deadline (never ticked on the server). */
export function Countdown({ deadline, total, serverNow, size }: { deadline: number | null; total: number; serverNow: () => number; size?: string }) {
  const now = useServerClock(deadline !== null, serverNow);
  return <TimerRing secondsLeft={secondsLeft(deadline, now)} totalSeconds={total} size={size} />;
}

/** The tally as bars, the favourite options highlighted. */
export function TallyBars({ options, tally, favourites, yourVote = null, tone = "paper" }: { options: string[]; tally: number[]; favourites: number[] | null; yourVote?: number | null; tone?: "paper" | "scene" }) {
  const total = tally.reduce((a, b) => a + b, 0);
  return (
    <ol className="flex flex-col gap-3">
      {options.map((option, i) => {
        const share = total > 0 ? tally[i] / total : 0;
        const top = favourites?.includes(i) ?? false;
        return (
          <li key={i} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3 font-display font-bold">
              <span className="min-w-0 break-words">
                {LETTERS[i]}. {option}
                {yourVote === i && <span className="ml-2 text-sm font-semibold opacity-80">(your vote)</span>}
              </span>
              <span className="tabular-nums">{tally[i]}</span>
            </div>
            <div className={`h-4 overflow-hidden rounded-full ${tone === "scene" ? "bg-on-scene/15" : "bg-surface-tint"}`}>
              <div className={`h-full rounded-full transition-[width] duration-[var(--duration-slide)] ${top ? "bg-accent" : "bg-brand"}`} style={{ width: `${Math.round(share * 100)}%` }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
