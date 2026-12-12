"use client";

import { useState, useSyncExternalStore } from "react";

/** How long "Copied!" stays on a button. */
const COPIED_MS = 1500;
const noopSubscribe = () => () => {};

/** Copies text and remembers which button did it, briefly, for its "Copied!" label. */
export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), COPIED_MS);
    } catch {
      /* clipboard blocked on http; the links are visible */
    }
  };
  return { copied, copy };
}

/** The full TV board link for this room ("" during server render). */
export function useBoardUrl(roomId: string) {
  const origin = useSyncExternalStore(noopSubscribe, () => location.origin, () => "");
  return `${origin}/display/${roomId}`;
}
