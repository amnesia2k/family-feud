"use client";

import { useMutation } from "convex/react";
import { useCallback, useEffect, useRef } from "react";
import { api } from "../../../convex/_generated/api";

/** How often to re-measure the offset: phone clocks drift and sleep. */
const RESYNC_MS = 30_000;

/**
 * Server time on this device. Countdowns subtract it from deadlines the
 * server set, so a phone whose clock is a few seconds off still shows the
 * same "seconds left" as the TV. The offset is measured round-trip, halfway.
 */
export function useServerTime(): () => number {
  const serverTime = useMutation(api.time.now);
  const offset = useRef(0);

  useEffect(() => {
    let stopped = false;
    const sync = async () => {
      const sent = Date.now();
      try {
        const server = await serverTime({});
        if (!stopped) offset.current = server - (sent + Date.now()) / 2;
      } catch {
        // Offline: keep the last offset and try again on the next tick.
      }
    };
    void sync();
    const id = setInterval(sync, RESYNC_MS);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [serverTime]);

  return useCallback(() => Date.now() + offset.current, []);
}
