"use client";

import { useMutation } from "convex/react";
import { useEffect } from "react";
import { api } from "../../../convex/_generated/api";

const SEEN_PREFIX = "partydeck.join-opened.";

/**
 * Tells the server, once per room per browser session, that this phone
 * opened a real room's join page: the admin dashboard compares it with the
 * guests who went on to join. Reloads and rejoins in the same tab don't count
 * again. Counting is best effort, so a failure is ignored.
 */
export function useJoinOpened(code: string, roomFound: boolean) {
  const joinOpened = useMutation(api.metrics.joinOpened);
  useEffect(() => {
    if (!roomFound) return;
    const key = SEEN_PREFIX + code.toUpperCase();
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Private mode can refuse storage; count this open anyway.
    }
    joinOpened({ code }).catch(() => {});
  }, [code, roomFound, joinOpened]);
}
