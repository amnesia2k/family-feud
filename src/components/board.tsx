"use client";

import type { TeamId } from "@/shared/types.ts";
import type { PublicTile } from "@/shared/views.ts";

// Public board pieces. Sizes use container-query units (cqh) so the same
// components scale with whatever stage box contains them: the full-screen
// display, a fixture frame, or the editor preview.

export const TEAM_FILL: Record<TeamId, string> = {
  A: "bg-royal text-white",
  B: "bg-gold text-ink",
};

export const TEAM_SWATCH: Record<TeamId, string> = {
  A: "bg-royal",
  B: "bg-gold",
};

/** Container that makes cqh/cqw units resolve against itself. */
export function Stage({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`surface-dark relative overflow-hidden bg-stage text-white [container-type:size] ${className}`}>{children}</div>;
}

/** Steps the answer size down for long labels so they fit in two lines. */
function labelSize(label = ""): string {
  if (label.length > 30) return "text-[2.5cqh]";
  if (label.length > 20) return "text-[2.9cqh]";
  return "text-[3.4cqh]";
}

export function Tile({ tile }: { tile: PublicTile }) {
  return (
    <div className="tile h-full min-h-0" data-revealed={tile.revealed}>
      <div className="tile-inner">
        <div
          className="tile-face flex items-center justify-center rounded-[1.2cqh] bg-royal shadow-[0_0.45cqh_0_var(--color-royal-edge)]"
          aria-label={tile.revealed ? undefined : `Answer ${tile.rank}, hidden`}
        >
          <span className="font-display text-[5cqh] leading-none font-black text-white tabular">{tile.rank}</span>
        </div>
        <div className="tile-face tile-back flex overflow-hidden rounded-[1.2cqh] bg-paper text-ink">
          <span className="flex min-w-0 flex-1 items-center px-[1.8cqh]">
            <span className={`line-clamp-2 font-display leading-[1.08] font-black break-words ${labelSize(tile.label)}`}>{tile.label}</span>
          </span>
          <span className="flex w-[11cqh] shrink-0 items-center justify-center bg-gold font-display text-[4.4cqh] font-black text-ink tabular">
            {tile.points}
          </span>
        </div>
      </div>
    </div>
  );
}

/** 1–4 answers in one column; 5–8 in two columns that read down the left, then down the right. */
export function Board({ tiles }: { tiles: PublicTile[] }) {
  const cols = tiles.length <= 4 ? 1 : 2;
  const rows = cols === 1 ? Math.max(tiles.length, 1) : Math.ceil(tiles.length / 2);
  return (
    <div
      className={`grid h-full gap-[1.4cqh] ${cols === 1 ? "mx-auto w-[62%]" : "w-full"}`}
      style={{ gridAutoFlow: "column", gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`, gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {tiles.map((t) => (
        <Tile key={t.rank} tile={t} />
      ))}
    </div>
  );
}

export function TeamPanel({
  team,
  name,
  score,
  outlined,
  tag,
}: {
  team: TeamId;
  name: string;
  score: number;
  outlined?: boolean;
  tag?: string | null;
}) {
  return (
    <div className="flex flex-col items-stretch gap-[1.4cqh]">
      <div
        className={`flex flex-col gap-[0.6cqh] rounded-[1.6cqh] px-[2cqh] py-[1.8cqh] ${TEAM_FILL[team]} ${
          outlined ? "outline-[0.7cqh] outline-offset-[0.7cqh] outline-paper outline-solid" : ""
        }`}
      >
        <span className="line-clamp-3 font-display text-[2.9cqh] leading-tight font-black break-words">{name}</span>
        <span className="text-[2.1cqh] font-semibold">Score</span>
        <span className="font-display text-[8cqh] leading-none font-black tabular">{score}</span>
      </div>
      <div className="flex min-h-[4.4cqh] justify-center">
        {tag && <span className="rounded-[1cqh] bg-paper px-[1.4cqh] py-[0.6cqh] text-center text-[2.2cqh] font-bold text-ink">{tag}</span>}
      </div>
    </div>
  );
}

export function StrikeMeter({ count, max = 3 }: { count: number; max?: number }) {
  const n = Math.min(count, max);
  return (
    <div className="flex items-center gap-[1.4cqh]" role="status" aria-label={`${n} of ${max} strikes`}>
      <div className="flex gap-[1cqh]">
        {Array.from({ length: max }, (_, i) => (
          <span
            key={i}
            className={`flex h-[5cqh] w-[5cqh] items-center justify-center rounded-full font-display text-[3cqh] font-black ${
              i < n ? "bg-strike text-white" : "border-[0.35cqh] border-white/40 text-transparent"
            }`}
          >
            ✕
          </span>
        ))}
      </div>
      <span className="text-[2.4cqh] font-semibold text-white">
        {n} of {max} strikes
      </span>
    </div>
  );
}

/** Small labelled number box: round pot, combined total, etc. */
export function ValueBox({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="flex min-w-[22cqh] flex-col items-center rounded-[1.4cqh] bg-paper px-[2.4cqh] py-[1cqh] text-ink">
      <span className="text-[2.1cqh] font-bold tracking-wide uppercase">{label}</span>
      <span className="font-display text-[6.4cqh] leading-none font-black tabular">{value}</span>
      {sub && <span className="text-[2.1cqh] font-semibold text-muted">{sub}</span>}
    </div>
  );
}
