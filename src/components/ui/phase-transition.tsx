"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { DURATION, EASE } from "@/lib/motion.ts";
import { TEAM_STYLE, type TeamSlot } from "./team-palette.ts";
import { TeamShape } from "./team-shape.tsx";

/** How long the title card holds the screen, in ms: long enough to read, short enough not to stall the show. */
const HOLD_MS = 1500;

export interface PhaseCard {
  title: string;
  subtitle?: string;
  /** Carries a team's colour and shape through the cut; omit for the accent colour. */
  slot?: TeamSlot;
}

interface PhaseTransitionProps {
  /** Changes whenever the show moves to a new segment ("round-2", "fast-money"). */
  phaseKey: string;
  card: PhaseCard;
}

/**
 * The cut between segments, like a TV show going to a new round
 * (ui-revamp-plan §5: "a transition between every game phase"). A coloured
 * band wipes across the stage with the segment's title, then clears. It
 * never plays for the segment already on screen when the page loads, and
 * reduced motion fades the card instead of wiping it.
 */
export function PhaseTransition({ phaseKey, card }: PhaseTransitionProps) {
  const reduce = useReducedMotion();
  const [seenKey, setSeenKey] = useState(phaseKey);
  const [playing, setPlaying] = useState<(PhaseCard & { key: string }) | null>(null);

  // A new key: remember it and start the card (React's "adjust state on a prop change" pattern).
  // A card with no title is a cut with no card: for segments that make their own entrance.
  if (seenKey !== phaseKey) {
    setSeenKey(phaseKey);
    setPlaying(card.title ? { ...card, key: phaseKey } : null);
  }

  useEffect(() => {
    if (!playing) return;
    const hide = setTimeout(() => setPlaying(null), HOLD_MS);
    return () => clearTimeout(hide);
  }, [playing]);

  return (
    <AnimatePresence>
      {playing && <PhaseCardView key={playing.key} card={playing} reduce={!!reduce} />}
    </AnimatePresence>
  );
}

/** The title card on its own, for the gallery and for anything that times it itself. */
export function PhaseCardView({ card, reduce = false }: { card: PhaseCard; reduce?: boolean }) {
  const team = card.slot ? TEAM_STYLE[card.slot] : null;
  const fill = team ? team.fill : "bg-accent text-on-accent";
  const edge = team ? team.edge : "var(--color-accent-edge)";
  const wipe = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { x: "-110%", skewX: -8 }, animate: { x: "0%", skewX: -8 }, exit: { x: "110%", skewX: -8 } };
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center overflow-hidden" aria-live="polite">
      {/* Dim the board behind the card so the title is the one thing to read. */}
      <motion.div className="absolute inset-0 bg-scene-screen/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: DURATION.pop }} />
      <motion.div
        className={`relative -ml-[15%] flex h-[38cqh] w-[130%] shrink-0 items-center justify-center ${fill}`}
        style={{ boxShadow: `0 1.4cqh 0 ${edge}` }}
        {...wipe}
        transition={{ duration: DURATION.slide, ease: EASE.slide }}
      >
        <div className="flex skew-x-[8deg] items-center gap-[4cqh]">
          {team && <TeamShape shape={team.shape} className="h-[16cqh] w-[16cqh] shrink-0" label={`${team.colour} ${team.shape}`} />}
          <div className="flex flex-col">
            <span className="font-display text-[13cqh] leading-none font-bold">{card.title}</span>
            {card.subtitle && <span className="font-display text-[4.4cqh] leading-tight font-semibold opacity-85">{card.subtitle}</span>}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
