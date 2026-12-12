"use client";

import usePresence from "@convex-dev/presence/react";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { TeamView } from "@/games/survey-says/views.ts";
import type { Viewed } from "@/platform/viewed.ts";
import { useCallback } from "react";
import { actionId } from "./action-id.ts";
import type { Ack } from "@/platform/ack.ts";
import type { TeamId } from "@/games/survey-says/types.ts";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { toAck } from "./to-ack.ts";
import { useOnline } from "./use-online.ts";
import { useApplyLook } from "@/features/theme/look.ts";

/**
 * A team phone's live room: its team view (no hidden answers), the buzz
 * command, and a presence heartbeat so the host sees the phone connected.
 */
export function useTeamRoom(roomId: string, token: string, team: TeamId) {
  const id = roomId as Id<"rooms">;
  const result = useQuery(api.participants.view, { roomId: id, token }) as Viewed<FunctionReturnType<typeof api.participants.view>, TeamView> | undefined;
  // The room wears its host's look (fonts and palette).
  useApplyLook(result?.status === "ok" ? result.look : undefined);
  const command = useMutation(api.participants.command);
  usePresence(api.presence, roomId, team);

  const buzz = useCallback(
    (windowId: string): Promise<Ack> => toAck(command({ roomId: id, token, actionId: actionId(), command: { type: "buzz", windowId } })),
    [command, id, token],
  );
  return { result, online: useOnline(), buzz };
}
