"use client";

import { useEffect } from "react";
import type { Look } from "@/platform/look.ts";
import { LOOK_STORAGE_KEY } from "./storage-keys.ts";

/**
 * Put a look on the page: <html> data attributes switch the font and palette
 * tokens in globals.css. Remembered locally so the pre-paint script
 * (theme-script.tsx) can apply it before the next page shows.
 */
export function applyLook(look: Look) {
  paintLook(look);
  try {
    localStorage.setItem(LOOK_STORAGE_KEY, JSON.stringify(look));
  } catch {
    // Private mode or storage full: the look still applies, it just isn't remembered.
  }
}

/** Put a look on this page only, without remembering it (the /fixtures preview). */
export function paintLook(look: Look) {
  const root = document.documentElement;
  root.dataset.palette = look.palette;
  root.dataset.headingFont = look.headingFont;
  root.dataset.textFont = look.textFont;
}

/** Apply a look from the server whenever it arrives or changes. */
export function useApplyLook(look: Look | undefined | null) {
  const key = look ? `${look.palette}|${look.headingFont}|${look.textFont}` : null;
  useEffect(() => {
    if (look) applyLook(look);
    // `key` captures every field of the look.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
