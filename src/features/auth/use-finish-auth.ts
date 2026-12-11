"use client";

import type { SetActiveNavigate } from "@clerk/nextjs/types";
import { useRouter } from "next/navigation";

/**
 * The `navigate` callback for Clerk's `finalize()`: moves to `destination`
 * once the new session is active. `decorateUrl` may return an absolute URL
 * (Safari ITP cookie refresh), which needs a full page load.
 */
export function useFinishAuth(destination: string): SetActiveNavigate {
  const router = useRouter();
  return async ({ decorateUrl }) => {
    const url = decorateUrl(destination);
    if (url.startsWith("http")) window.location.href = url;
    else router.push(url);
  };
}
