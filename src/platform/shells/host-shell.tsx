"use client";

import { useQuery } from "convex/react";
import { use } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { EventBar } from "@/features/events/event-bar.tsx";
import { useConnectionToast } from "@/features/game/use-connection-toast.ts";
import { useOnline } from "@/features/game/use-online.ts";
import { useApplyLook } from "@/features/theme/look.ts";
import { screensFor } from "@/games/client-registry.tsx";
import { api } from "../../../convex/_generated/api";
import { NoAccess } from "./no-access.tsx";
import { UnknownGame } from "./unknown-game.tsx";

/**
 * The host console's frame for any game: loads the room, turns away anyone
 * who isn't its host, wears the host's look, warns while offline, then hands
 * the console to the room's game. The game's own hook subscribes to the same
 * query with the same args, which Convex serves from this one subscription.
 */
export function HostShell({ params }: { params: Promise<{ room: string }> }) {
  const { room } = use(params);
  const result = useQuery(api.rooms.hostRoom, { roomId: room });
  useApplyLook(result?.status === "ok" ? result.look : undefined);
  useConnectionToast(useOnline(), "Reconnecting. Controls are paused.");

  if (!result) return <LoadingScreen label="Connecting to your room" />;
  if (result.status !== "ok") return <NoAccess status={result.status} room={room} />;
  const screens = screensFor(result.gameId);
  if (!screens) return <UnknownGame />;
  if (!result.eventId) return <screens.Host room={room} />;
  return (
    // A game inside Event Mode: the event bar sits at the bottom, so leave it room.
    <div className="pb-28 sm:pb-20">
      <screens.Host room={room} />
      <EventBar eventId={result.eventId} roomId={room} />
    </div>
  );
}
