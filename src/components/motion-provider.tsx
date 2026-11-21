"use client";

import { MotionConfig } from "motion/react";

/** App-wide Motion settings: honour the OS "reduce motion" setting (transforms snap, fades stay). */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
