"use client";

import usePresence from "@convex-dev/presence/react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useOnline } from "./use-online.ts";
import { useServerTime } from "./use-server-time.ts";

/**
 * The TV board's live room: the public view only (no hidden answers), and a
 * presence heartbeat so the host console shows the TV as connected.
 */
export function useDisplayRoom(roomId: string) {
  const result = useQuery(api.rooms.displayRoom, { roomId });
  usePresence(api.presence, roomId, "display");
  return { result, online: useOnline(), serverNow: useServerTime() };
}
