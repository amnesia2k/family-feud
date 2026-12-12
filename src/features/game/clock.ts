"use client";

import { useEffect, useState } from "react";

/**
 * Current server time as state, refreshed every `ms` while `active`.
 * Returned as a value (not a re-render trigger) so the React Compiler sees
 * countdown math depend on it instead of memoizing a stale result.
 */
export function useServerClock(active: boolean, serverNow: () => number, ms = 100): number {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(serverNow());
    const id = setInterval(tick, ms);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(id);
      clearTimeout(first);
    };
  }, [active, ms, serverNow]);
  return now;
}

/** Whole seconds until `deadline`, never negative; 0 when there is no deadline. */
export function secondsLeft(deadline: number | null, now: number): number {
  if (deadline === null) return 0;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
