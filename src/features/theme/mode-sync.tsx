"use client";

import { useMode } from "./mode.ts";

/** Keeps data-mode in step when the device switches light/dark or another tab changes the choice. */
export function ModeSync() {
  useMode();
  return null;
}
