"use client";

import { motion, useReducedMotion } from "motion/react";
import { DURATION, EASE } from "@/lib/motion.ts";

// Stage pieces are sized in container-query units (cqh), so they scale with
// the Stage box that holds them: the full-screen TV, a fixture frame or the
// pack editor's preview. Put them inside a Stage (src/components/board.tsx).

export type RevealTileSize = "board" | "hero";

const SIZE: Record<RevealTileSize, { rank: string; points: string; pad: string; radius: string }> = {
  board: { rank: "aspect-square h-[72%] max-h-[7cqh] text-[3.6cqh]", points: "text-[4cqh] px-[1.4cqh] py-[0.5cqh]", pad: "gap-[1.8cqh] px-[1.8cqh]", radius: "rounded-[1.8cqh]" },
  // Sudden Death's single No. 1 answer: one big tile in the middle of the stage.
  hero: { rank: "aspect-square h-[70%] max-h-[9cqh] text-[4.8cqh]", points: "text-[5.4cqh] px-[1.8cqh] py-[0.6cqh]", pad: "gap-[2.4cqh] px-[2.4cqh]", radius: "rounded-[2.2cqh]" },
};

/** Steps the answer size down for long labels so they still fit in two lines. */
function labelSize(label: string, size: RevealTileSize): string {
  if (size === "hero") return label.length > 24 ? "text-[4cqh]" : "text-[5.2cqh]";
  if (label.length > 30) return "text-[2.6cqh]";
  if (label.length > 20) return "text-[3cqh]";
  return "text-[3.6cqh]";
}

interface RevealTileProps {
  rank: number;
  revealed: boolean;
  /** Only present once revealed: hidden answers never reach the TV. */
  label?: string;
  points?: number;
  size?: RevealTileSize;
}

/**
 * One answer on the board, as a card that flips over (creative plan › Motion:
 * "flip"). Face down: a dark slot with its rank. Face up: a brand-coloured
 * piece with the answer and its points. Reduced motion swaps faces without
 * turning.
 */
export function RevealTile({ rank, revealed, label = "", points, size = "board" }: RevealTileProps) {
  const reduce = useReducedMotion();
  const s = SIZE[size];
  return (
    <div className="tile h-full min-h-0" data-revealed={revealed}>
      {/* initial={false}: tiles already open when the page loads don't replay the flip. */}
      <motion.div
        className="tile-inner"
        initial={false}
        animate={{ rotateX: revealed ? 180 : 0, scale: revealed && !reduce ? [1, 1.05, 1] : 1 }}
        transition={reduce ? { duration: 0 } : { rotateX: { duration: DURATION.flip, ease: EASE.flip }, scale: { duration: DURATION.flip, ease: EASE.pop } }}
      >
        <div
          className={`tile-face flex items-center justify-center bg-on-scene/[0.07] ${s.radius}`}
          style={{ boxShadow: "inset 0 0 0 0.25cqh color-mix(in srgb, var(--color-on-scene) 14%, transparent), 0 0.6cqh 0 rgb(0 0 0 / 0.35)" }}
          aria-label={revealed ? undefined : `Answer ${rank}, hidden`}
        >
          <span className={`grid place-items-center rounded-full bg-on-scene/10 font-display leading-none font-bold text-on-scene/85 tabular ${s.rank}`}>{rank}</span>
        </div>
        <div
          className={`tile-face tile-back flex items-center bg-brand text-on-brand ${s.radius} ${s.pad}`}
          style={{ boxShadow: "0 0.6cqh 0 var(--color-brand-edge), 0 0 4cqh color-mix(in srgb, var(--color-brand) 40%, transparent)" }}
        >
          <span className={`grid shrink-0 place-items-center rounded-full bg-on-brand/20 font-display leading-none font-bold tabular ${s.rank}`}>{rank}</span>
          <span className={`line-clamp-2 min-w-0 flex-1 font-display leading-[1.08] font-bold uppercase break-words ${labelSize(label, size)}`}>{label}</span>
          {points !== undefined && (
            <span className={`shrink-0 rounded-[1.2cqh] bg-scene/25 font-display leading-none font-bold tabular ${s.points}`}>{points}</span>
          )}
        </div>
      </motion.div>
    </div>
  );
}
