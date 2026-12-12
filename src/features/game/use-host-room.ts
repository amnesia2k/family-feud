"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useCallback } from "react";
import { actionId } from "./action-id.ts";
import type { HostCommand } from "@/games/survey-says/protocol.ts";
import type { Ack } from "@/platform/ack.ts";
import type { Viewed } from "@/platform/viewed.ts";
import type { HostView } from "@/games/survey-says/views.ts";
import type { TeamId } from "@/games/survey-says/types.ts";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { toAck } from "./to-ack.ts";
import { useOnline } from "./use-online.ts";
import { useServerTime } from "./use-server-time.ts";
import { useApplyLook } from "@/features/theme/look.ts";

/**
 * The host console's live room: the full view (hidden answers included),
 * plus commands. `result` is undefined while loading, then a status:
 * ok, signedOut, notFound or forbidden.
 */
export function useHostRoom(roomId: string) {
  const result = useQuery(api.rooms.hostRoom, { roomId }) as Viewed<FunctionReturnType<typeof api.rooms.hostRoom>, HostView> | undefined;
  // The room wears its host's look (fonts and palette).
  useApplyLook(result?.status === "ok" ? result.look : undefined);
  const command = useMutation(api.rooms.command);
  const releaseSeat = useMutation(api.participants.release);
  const online = useOnline();
  const serverNow = useServerTime();
  const id = roomId as Id<"rooms">;

  const send = useCallback(
    (cmd: HostCommand, stageId: number): Promise<Ack> => toAck(command({ roomId: id, actionId: actionId(), stageId, command: cmd })),
    [command, id],
  );
  const release = useCallback((team: TeamId): Promise<Ack> => toAck(releaseSeat({ roomId: id, seat: team })), [releaseSeat, id]);

  return { result, online, send, release, serverNow };
}
