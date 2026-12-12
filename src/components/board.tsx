"use client";

import { motion } from "motion/react";
import type { TeamId } from "@/shared/types.ts";
import type { PublicTile } from "@/shared/views.ts";

// Public board pieces. Sizes use container-query units (cqh) so the same
// components scale with whatever stage box contains them: the full-screen
// display, a fixture frame, or the editor preview.

export const TEAM_FILL: Record<TeamId, string> = {
  A: "bg-brand text-on-brand",
  B: "bg-accent text-on-accent",
};

export const TEAM_SWATCH: Record<TeamId, string> = {
  A: "bg-brand",
  B: "bg-accent",
};

/** Team accent for text on light surfaces (moderator console, phones). */
export const TEAM_TEXT: Record<TeamId, string> = {
  A: "text-brand",
  B: "text-accent-edge",
};

/** Light team tint for rows and chips on light surfaces. */
export const TEAM_TINT: Record<TeamId, string> = {
  A: "bg-brand-wash",
  B: "bg-accent-wash",
};

export const teamNumber = (t: TeamId) => (t === "A" ? 1 : 2);

/** Container that makes cqh/cqw units resolve against itself. */
export function Stage({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`surface-dark tv-stage relative overflow-hidden text-on-stage [container-type:size] ${className}`}>{children}</div>;
}

/** Steps the answer size down for long labels so they fit in two lines. */
function labelSize(label = ""): string {
  if (label.length > 30) return "text-[2.5cqh]";
  if (label.length > 20) return "text-[2.9cqh]";
  return "text-[3.4cqh]";
}

/**
 * One answer slot. Hidden: a quiet translucent slot with the rank and dashes.
 * Revealed: flips to a bright blue slot with the answer and its points.
 */
export function Tile({ tile }: { tile: PublicTile }) {
  return (
    <div className="tile h-full min-h-0" data-revealed={tile.revealed}>
      {/* initial={false}: tiles already open when the page loads don't replay the flip. */}
      <motion.div
        className="tile-inner"
        initial={false}
        animate={{ rotateX: tile.revealed ? 180 : 0, scale: tile.revealed ? [1, 1.06, 1] : 1 }}
        transition={{ rotateX: { type: "spring", visualDuration: 0.38, bounce: 0.3 }, scale: { duration: 0.38, ease: "easeOut" } }}
      >
        <div
          className="tile-face flex items-center gap-[2cqh] rounded-[1.4cqh] border-[0.25cqh] border-on-stage/15 bg-on-stage/[0.07] px-[2.4cqh]"
          aria-label={tile.revealed ? undefined : `Answer ${tile.rank}, hidden`}
        >
          <span className="font-display text-[4.4cqh] leading-none font-bold text-on-stage/85 tabular">{tile.rank}</span>
          <span className="flex gap-[0.8cqh]" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-[0.7cqh] w-[2.6cqh] rounded-full bg-on-stage/25" />
            ))}
          </span>
        </div>
        <div className="tile-face tile-back flex items-center gap-[2cqh] rounded-[1.4cqh] border-[0.25cqh] border-brand-soft bg-brand px-[2.4cqh] text-on-brand shadow-[0_0_3cqh_color-mix(in_srgb,var(--color-brand)_55%,transparent)]">
          <span className="font-display text-[4.4cqh] leading-none font-bold tabular">{tile.rank}</span>
          <span className={`line-clamp-2 min-w-0 flex-1 font-display leading-[1.08] font-bold uppercase break-words ${labelSize(tile.label)}`}>{tile.label}</span>
          <span className="shrink-0 rounded-[1cqh] bg-on-brand/20 px-[1.4cqh] py-[0.6cqh] font-display text-[3.8cqh] leading-none font-bold tabular">{tile.points}</span>
        </div>
      </motion.div>
    </div>
  );
}

/** Answers in two columns, reading top to bottom: 1–4 down the left, 5–8 down the right. */
export function Board({ tiles }: { tiles: PublicTile[] }) {
  const rows = Math.max(2, Math.ceil(tiles.length / 2));
  return (
    <div className="grid h-full w-full grid-flow-col grid-cols-2 gap-[2cqh]" style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
      {tiles.map((t) => (
        <Tile key={t.rank} tile={t} />
      ))}
    </div>
  );
}

/** Three strike boxes for the top bar; struck ones turn red. */
export function StrikeBoxes({ count, max = 3 }: { count: number; max?: number }) {
  const n = Math.min(count, max);
  return (
    <div className="flex gap-[1cqh]" role="status" aria-label={`${n} of ${max} strikes`}>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className={`flex h-[5.6cqh] w-[5.6cqh] items-center justify-center rounded-[1cqh] font-display text-[3.4cqh] leading-none font-bold ${
            i < n ? "bg-strike text-white shadow-[0_0_2cqh_color-mix(in_srgb,var(--color-strike)_50%,transparent)]" : "bg-on-stage/[0.06] text-on-stage/25"
          }`}
        >
          ✕
        </span>
      ))}
    </div>
  );
}

/** Full-width score panel; the two panels split the bottom of the board. */
export function TeamPanel({ team, name, score, active, tag }: { team: TeamId; name: string; score: number; active?: boolean; tag?: string | null }) {
  // The team's colour mixed into the stage: stronger when it's their turn.
  const tone =
    team === "A"
      ? active
        ? "bg-[color-mix(in_srgb,var(--color-brand)_40%,var(--color-stage))]"
        : "bg-[color-mix(in_srgb,var(--color-brand)_18%,var(--color-stage))]"
      : active
        ? "bg-[color-mix(in_srgb,var(--color-accent)_40%,var(--color-stage))]"
        : "bg-[color-mix(in_srgb,var(--color-accent)_18%,var(--color-stage))]";
  return (
    <div className={`flex flex-col items-center justify-center gap-[0.6cqh] ${tone} ${active ? "shadow-[inset_0_0.5cqh_0_currentColor]" : ""} text-on-stage`}>
      {/* Same slot on both panels so names and scores line up side by side. */}
      <span className={`h-[3.2cqh] rounded-full px-[1.6cqh] text-[2cqh] leading-[3.2cqh] font-bold ${tag ? (team === "A" ? "bg-brand text-on-brand" : "bg-accent text-on-accent") : "invisible"}`}>{tag ?? "–"}</span>
      <span className="line-clamp-1 max-w-[90%] font-display text-[2.6cqh] font-bold tracking-wide uppercase">{name}</span>
      <span className="font-display text-[8.5cqh] leading-none font-bold text-on-stage tabular">{score}</span>
    </div>
  );
}

/** Small labelled number box: round pot, combined total, etc. */
export function ValueBox({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="flex min-w-[22cqh] flex-col items-center rounded-[1.4cqh] border-[0.25cqh] border-on-stage/15 bg-on-stage/[0.08] px-[2.4cqh] py-[1cqh] text-on-stage">
      <span className="text-[2cqh] font-bold tracking-wide text-on-stage/70 uppercase">{label}</span>
      <span className="font-display text-[6cqh] leading-none font-bold tabular">{value}</span>
      {sub && <span className="text-[2cqh] font-semibold text-on-stage/60">{sub}</span>}
    </div>
  );
}
