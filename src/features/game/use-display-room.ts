"use client";

import usePresence from "@convex-dev/presence/react";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { PublicView } from "@/games/survey-says/views.ts";
import type { Viewed } from "@/platform/viewed.ts";
import { api } from "../../../convex/_generated/api";
import { useOnline } from "./use-online.ts";
import { useServerTime } from "./use-server-time.ts";
import { useApplyLook } from "@/features/theme/look.ts";

/**
 * The TV board's live room: the public view only (no hidden answers), and a
 * presence heartbeat so the host console shows the TV as connected.
 */
export function useDisplayRoom(roomId: string) {
  const result = useQuery(api.rooms.displayRoom, { roomId }) as Viewed<FunctionReturnType<typeof api.rooms.displayRoom>, PublicView> | undefined;
  // The room wears its host's look (fonts and palette).
  useApplyLook(result?.status === "ok" ? result.look : undefined);
  usePresence(api.presence, roomId, "display");
  return { result, online: useOnline(), serverNow: useServerTime() };
}
