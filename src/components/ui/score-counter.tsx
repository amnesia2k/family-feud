"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect } from "react";
import { DURATION, EASE } from "@/lib/motion.ts";

interface ScoreCounterProps {
  value: number;
  className?: string;
}

/**
 * A score that rolls up to its new value (creative plan › Motion: "count").
 * The server-rendered number is already final, and reduced motion jumps there.
 */
export function ScoreCounter({ value, className = "" }: ScoreCounterProps) {
  const reduce = useReducedMotion();
  const shown = useMotionValue(value);
  const rounded = useTransform(shown, (v) => Math.round(v).toString());

  useEffect(() => {
    if (reduce) {
      shown.set(value);
      return;
    }
    const controls = animate(shown, value, { duration: DURATION.count, ease: EASE.slide });
    return () => controls.stop();
  }, [value, reduce, shown]);

  return (
    <span className={`tabular ${className}`}>
      <span className="sr-only">{value}</span>
      <motion.span aria-hidden="true">{rounded}</motion.span>
    </span>
  );
}
