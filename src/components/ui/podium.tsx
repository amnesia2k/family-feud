"use client";

import { motion } from "motion/react";
import { DURATION, EASE } from "@/lib/motion.ts";
import { ScoreCounter } from "./score-counter.tsx";
import { TEAM_STYLE, type TeamSlot } from "./team-palette.ts";
import { TeamShape } from "./team-shape.tsx";

export interface PodiumEntry {
  slot: TeamSlot;
  name: string;
  score: number;
  /** 1, 2 or 3. Tied teams share a place. */
  place: 1 | 2 | 3;
}

/** Block height per place, as a share of the podium's height. */
const BLOCK_HEIGHT: Record<PodiumEntry["place"], string> = { 1: "h-[62%]", 2: "h-[44%]", 3: "h-[32%]" };

/** Who stands where: second on the left, first in the middle, third on the right. */
const STAND_ORDER: Record<PodiumEntry["place"], number> = { 2: 0, 1: 1, 3: 2 };

/** Pause between blocks rising, lowest place first, so the winner lands last. */
const RISE_STAGGER = 0.25;

interface PodiumProps {
  /** Up to three teams; more are ignored (the TV shows the top few only). */
  entries: PodiumEntry[];
  className?: string;
}

/**
 * The end-of-game podium (ui-revamp-plan §6 › Scoring). Blocks rise from the
 * floor in the team colours, with each team's shape on its block. Sized to
 * its box: give it a height. Reduced motion shows it already standing.
 */
export function Podium({ entries, className = "h-[50cqh] w-[70cqw]" }: PodiumProps) {
  const standing = [...entries].slice(0, 3).sort((a, b) => STAND_ORDER[a.place] - STAND_ORDER[b.place] || a.name.localeCompare(b.name));
  return (
    <ol className={`flex items-end justify-center gap-[2cqw] ${className}`} aria-label="Final standings">
      {standing.map((entry, i) => {
        const team = TEAM_STYLE[entry.slot];
        const delay = (3 - entry.place) * RISE_STAGGER;
        return (
          <li key={`${entry.slot}-${i}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-[1.4cqh]">
            <motion.div
              className="flex max-w-full flex-col items-center gap-[0.6cqh] text-on-scene"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.pop, ease: EASE.pop, delay: delay + DURATION.slide }}
            >
              <span className="max-w-full truncate font-display text-[4cqh] leading-tight font-bold">{entry.name}</span>
              <ScoreCounter value={entry.score} className="font-display text-[5.4cqh] leading-none font-bold text-accent" />
            </motion.div>
            <motion.div
              className={`flex w-full origin-bottom flex-col items-center justify-start gap-[1cqh] rounded-t-[2.4cqh] pt-[2cqh] ${team.fill} ${BLOCK_HEIGHT[entry.place]}`}
              style={{ boxShadow: `inset 0 -1.2cqh 0 ${team.edge}` }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: DURATION.slide, ease: EASE.slide, delay }}
            >
              <TeamShape shape={team.shape} className="h-[7cqh] w-[7cqh]" label={`${team.colour} ${team.shape}`} />
              <span className="font-display text-[7cqh] leading-none font-bold" aria-label={`Place ${entry.place}`}>
                {entry.place}
              </span>
            </motion.div>
          </li>
        );
      })}
    </ol>
  );
}
