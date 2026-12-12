"use client";

import { SiteIcon } from "@/components/site-icon";
import { setPreference, useMode } from "./mode.ts";

/**
 * Flip this device between light and dark, on any screen (in-game included).
 * The choice stays on this device; "follow the device" lives in Display
 * settings on the account page.
 */
export function ModeToggle({ className = "" }: { className?: string }) {
  const { mode } = useMode();
  const next = mode === "dark" ? "light" : "dark";
  return (
    <button type="button" className={`mode-toggle ${className}`} onClick={() => setPreference(next)} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <SiteIcon name={mode === "dark" ? "sun" : "moon"} />
    </button>
  );
}
