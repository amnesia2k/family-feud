"use client";

import { motion } from "motion/react";
import { Confetti } from "@/components/celebrate.tsx";
import { TEAM_STYLE, type TeamSlot } from "./team-palette.ts";

export type CelebrationLevel = "small" | "big";

const LEVEL: Record<CelebrationLevel, { count: number; size: number }> = {
  small: { count: 28, size: 1 },
  // The final win on the TV: more pieces, and bigger, so the back row sees them.
  big: { count: 64, size: 1.5 },
};

/** Team colour first, then the platform colours, so the room sees who won. */
function confettiColours(slot?: TeamSlot): string[] {
  const party = ["var(--color-accent)", "var(--color-on-scene)", "var(--color-accent-soft)", "var(--color-brand)"];
  if (!slot) return party;
  const edge = TEAM_STYLE[slot].edge;
  const fill = `var(--color-team-${slot})`;
  return [fill, ...party.slice(0, 2), fill, edge, party[2]];
}

interface CelebrationProps {
  /** The winning team, whose colour leads the confetti and the flash. */
  slot?: TeamSlot;
  level?: CelebrationLevel;
}

/**
 * A big moment, earned (creative plan › Motion): a flash of light from the
 * middle, then confetti in the winner's colours. Decorative and
 * click-through; reduced motion shows neither.
 */
export function Celebration({ slot, level = "big" }: CelebrationProps) {
  const l = LEVEL[level];
  const glow = slot ? `var(--color-team-${slot})` : "var(--color-accent)";
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Hidden by CSS rather than useReducedMotion: the server can't know the
          setting, and a different tree on the client breaks hydration. */}
      <motion.div
          className="absolute inset-0 motion-reduce:hidden"
          style={{ background: `radial-gradient(circle at 50% 45%, color-mix(in srgb, ${glow} 70%, transparent) 0%, transparent 60%)` }}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 0.25], scale: [0.4, 1.2, 1] }}
          transition={{ duration: 1.1, times: [0, 0.3, 1], ease: "easeOut" }}
        />
      <Confetti count={l.count} size={l.size} colors={confettiColours(slot)} />
    </div>
  );
}
