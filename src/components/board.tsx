"use client";

import { LeaderboardRow } from "@/components/ui/leaderboard-row.tsx";
import { RevealTile } from "@/components/ui/reveal-tile.tsx";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { TEAM_SLOT } from "@/components/ui/team-slot.ts";
import type { TeamId } from "@/games/survey-says/types.ts";
import type { PublicTile } from "@/games/survey-says/views.ts";

// Public board pieces. Sizes use container-query units (cqh) so the same
// components scale with whatever stage box contains them: the full-screen
// display, a fixture frame, or the editor preview.

// Team colours come from the team palette (Team A slot 1, Team B slot 2), so
// the TV, the phones and the console show each team the same way.
export const TEAM_FILL: Record<TeamId, string> = { A: TEAM_STYLE[1].fill, B: TEAM_STYLE[2].fill };

export const TEAM_SWATCH: Record<TeamId, string> = { A: "bg-team-1", B: "bg-team-2" };

/** Team accent for text on light surfaces (moderator console, phones). */
export const TEAM_TEXT: Record<TeamId, string> = { A: TEAM_STYLE[1].text, B: TEAM_STYLE[2].text };

/** Light team tint for rows and chips on light surfaces. */
export const TEAM_TINT: Record<TeamId, string> = { A: TEAM_STYLE[1].tint, B: TEAM_STYLE[2].tint };

// Team A is slot 1 (coral circle), Team B slot 2 (blue triangle); re-exported for the stage pieces.
export { TEAM_SLOT };

export const teamNumber = (t: TeamId) => (t === "A" ? 1 : 2);

/**
 * Container that makes cqh/cqw units resolve against itself. The stage is the
 * TV screen from the hero illustration: the dark scene colour in both modes,
 * with a soft spotlight in the middle and the felt-table dots.
 */
export function Stage({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={`surface-dark relative overflow-hidden bg-scene-screen text-on-scene [container-type:size] ${className}`}
      style={{
        backgroundImage:
          "radial-gradient(ellipse 70% 60% at 50% 38%, color-mix(in srgb, var(--color-scene) 95%, var(--color-on-scene)) 0%, transparent 75%), radial-gradient(color-mix(in srgb, var(--color-on-scene) 6%, transparent) 0.12cqh, transparent 0.18cqh)",
        backgroundSize: "100% 100%, 2.6cqh 2.6cqh",
      }}
    >
      {children}
    </div>
  );
}

/** One answer slot, flipping over when revealed (see RevealTile). */
export function Tile({ tile, size }: { tile: PublicTile; size?: "board" | "hero" }) {
  return <RevealTile rank={tile.rank} revealed={tile.revealed} label={tile.label} points={tile.points} size={size} />;
}

/** Answers in two columns, reading top to bottom: 1–4 down the left, 5–8 down the right. */
export function Board({ tiles }: { tiles: PublicTile[] }) {
  const rows = Math.max(2, Math.ceil(tiles.length / 2));
  return (
    <div className="grid h-full w-full grid-flow-col grid-cols-2 gap-x-[2.4cqh] gap-y-[2cqh]" style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
      {tiles.map((t) => (
        <Tile key={t.rank} tile={t} />
      ))}
    </div>
  );
}

/** The strike cross, drawn so it reads the same in every font. */
export function StrikeMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true">
      <path d="M5 5l14 14M19 5 5 19" />
    </svg>
  );
}

/** Three strike boxes for the top bar; struck ones turn into red pieces. */
export function StrikeBoxes({ count, max = 3 }: { count: number; max?: number }) {
  const n = Math.min(count, max);
  return (
    <div className="flex gap-[1.2cqh]" role="status" aria-label={`${n} of ${max} strikes`}>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className={`grid h-[6cqh] w-[6cqh] place-items-center rounded-[1.2cqh] transition-colors duration-[var(--duration-pop)] ${i < n ? "bg-strike text-on-scene" : "bg-on-scene/[0.06] text-on-scene/20"}`}
          style={{ boxShadow: i < n ? "0 0.5cqh 0 var(--color-strike-edge)" : "inset 0 0 0 0.25cqh color-mix(in srgb, var(--color-on-scene) 14%, transparent)" }}
        >
          <StrikeMark className="h-[3.4cqh] w-[3.4cqh]" />
        </span>
      ))}
    </div>
  );
}

/** A team's score panel along the bottom of the board. */
export function TeamPanel({ team, name, score, active, tag, avatar }: { team: TeamId; name: string; score: number; active?: boolean; tag?: string | null; avatar?: string | null }) {
  return <LeaderboardRow slot={TEAM_SLOT[team]} name={name} score={score} active={active} tag={tag} avatar={avatar} size="tv" />;
}

/** Small labelled number box: round pot, combined total, etc. */
export function ValueBox({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div
      className="flex min-w-[22cqh] flex-col items-center rounded-[2cqh] bg-on-scene/[0.08] px-[2.4cqh] py-[1.2cqh] text-on-scene"
      style={{ boxShadow: "inset 0 0 0 0.25cqh color-mix(in srgb, var(--color-on-scene) 14%, transparent)" }}
    >
      <span className="text-[2.2cqh] font-bold tracking-wide text-on-scene/70 uppercase">{label}</span>
      <span className="font-display text-[6cqh] leading-none font-bold tabular">{value}</span>
      {sub && <span className="text-[2cqh] font-semibold text-on-scene/60">{sub}</span>}
    </div>
  );
}
