"use client";

import { useConvexConnectionState } from "convex/react";

/** True while this tab has a live connection to Convex (controls pause otherwise). */
export function useOnline(): boolean {
  return useConvexConnectionState().isWebSocketConnected;
}
