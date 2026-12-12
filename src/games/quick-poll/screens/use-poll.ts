"use client";

import usePresence from "@convex-dev/presence/react";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useCallback } from "react";
import { actionId } from "@/features/game/action-id.ts";
import { toAck } from "@/features/game/to-ack.ts";
import { useOnline } from "@/features/game/use-online.ts";
import { useServerTime } from "@/features/game/use-server-time.ts";
import type { Ack } from "@/platform/ack.ts";
import type { Viewed } from "@/platform/viewed.ts";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import type { Poll } from "../types.ts";
import type { DisplayView, HostView, PlayerView } from "../views.ts";

// Quick Poll's live rooms. The shells already applied the host's look and
// handle loading and access; these hooks put the game's view types back on
// the platform's queries (see platform/viewed.ts).

type HostCommand = { type: "ask"; poll: Poll } | { type: "reveal" } | { type: "finish" };

export function usePollHost(room: string) {
  const result = useQuery(api.rooms.hostRoom, { roomId: room }) as Viewed<FunctionReturnType<typeof api.rooms.hostRoom>, HostView> | undefined;
  const command = useMutation(api.rooms.command);
  const release = useMutation(api.participants.release);
  const id = room as Id<"rooms">;
  const send = useCallback(
    (cmd: HostCommand, stageId: number): Promise<Ack> => toAck(command({ roomId: id, actionId: actionId(), stageId, command: cmd })),
    [command, id],
  );
  const remove = useCallback((participantId: string): Promise<Ack> => toAck(release({ roomId: id, participantId })), [release, id]);
  return { view: result?.status === "ok" ? result.view : null, online: useOnline(), serverNow: useServerTime(), send, remove };
}

export function usePollDisplay(room: string) {
  const result = useQuery(api.rooms.displayRoom, { roomId: room }) as Viewed<FunctionReturnType<typeof api.rooms.displayRoom>, DisplayView> | undefined;
  usePresence(api.presence, room, "display");
  return { view: result?.status === "ok" ? result.view : null, serverNow: useServerTime() };
}

/** A joined phone: its view, its vote command and a presence heartbeat under its participant ID. */
export function usePollPlayer(roomId: string, token: string, presenceId: string) {
  const id = roomId as Id<"rooms">;
  const result = useQuery(api.participants.view, { roomId: id, token }) as Viewed<FunctionReturnType<typeof api.participants.view>, PlayerView> | undefined;
  const command = useMutation(api.participants.command);
  usePresence(api.presence, roomId, presenceId);
  const vote = useCallback(
    (option: number): Promise<Ack> => toAck(command({ roomId: id, token, actionId: actionId(), command: { type: "vote", option } })),
    [command, id, token],
  );
  return { result, online: useOnline(), serverNow: useServerTime(), vote };
}
