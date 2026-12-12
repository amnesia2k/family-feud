"use client";

import usePresence from "@convex-dev/presence/react";
import { useMutation, useQuery } from "convex/react";
import { useCallback } from "react";
import { actionId } from "@/lib/client.ts";
import type { Ack } from "@/shared/protocol.ts";
import type { TeamId } from "@/shared/types.ts";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { toAck } from "./to-ack.ts";
import { useOnline } from "./use-online.ts";

/**
 * A team phone's live room: its team view (no hidden answers), the buzz
 * command, and a presence heartbeat so the host sees the phone connected.
 */
export function useTeamRoom(roomId: string, token: string, team: TeamId) {
  const id = roomId as Id<"rooms">;
  const result = useQuery(api.teams.view, { roomId: id, token });
  const buzzMutation = useMutation(api.teams.buzz);
  usePresence(api.presence, roomId, team);

  const buzz = useCallback(
    (windowId: string): Promise<Ack> => toAck(buzzMutation({ roomId: id, token, actionId: actionId(), windowId })),
    [buzzMutation, id, token],
  );
  return { result, online: useOnline(), buzz };
}
