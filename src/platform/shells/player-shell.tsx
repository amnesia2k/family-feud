"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { buttonClass } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { EventPlayer } from "@/features/events/event-player.tsx";
import { useTeamPass } from "@/features/game/team-token.ts";
import { useJoinOpened } from "@/features/metrics/use-join-opened.ts";
import { useApplyLook } from "@/features/theme/look.ts";
import { screensFor } from "@/games/client-registry.tsx";
import { api } from "../../../convex/_generated/api";
import { UnknownGame } from "./unknown-game.tsx";

/**
 * A guest's phone for any game: looks the code up, says so when no room uses
 * it, wears the host's look, then hands the phone to the room's game. The
 * game's screen asks for the same join info (same args, one subscription).
 * A code that is an Event Mode event goes to the event's phone instead, and a
 * new phone on one of that event's games is sent to the event first, so it
 * joins the night (and its leaderboard) rather than a single game.
 */
export function PlayerShell({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const pass = useTeamPass(code);
  const info = useQuery(api.participants.joinInfo, pass === undefined ? "skip" : { code, token: pass?.token });
  useApplyLook(info?.look);
  useJoinOpened(code, Boolean(info));
  const event = useQuery(api.events.lookup, info === null ? { code } : "skip");
  const router = useRouter();
  const toEvent = info && !info.you && pass === null ? info.eventCode : null;
  useEffect(() => {
    if (toEvent) router.replace(`/join/${toEvent}`);
  }, [toEvent, router]);

  if (info === null && event === undefined) return <LoadingScreen label={`Looking up ${code}`} />;
  if (info === null && event) return <EventPlayer code={event.code} eventName={event.name} ended={event.ended} look={event.look} />;
  if (info === null) return <NoRoom code={code} />;
  if (toEvent) return <LoadingScreen label="Joining the event" />;
  if (!info) return <LoadingScreen label={`Looking up game ${code}`} />;
  const screens = screensFor(info.gameId);
  if (!screens) return <UnknownGame />;
  return <screens.Player code={code} />;
}

function NoRoom({ code }: { code: string }) {
  return (
    <PhoneShell>
      <div className="flex flex-col items-center gap-4 text-center">
        <RoomCode code={code.slice(0, 8)} size="sm" />
        <h1 className="font-display text-3xl leading-tight font-bold">Can&apos;t find that game</h1>
        <p className="text-muted">No game uses the code {code.toUpperCase()}. Check the letters on the TV and try again.</p>
        <Link href="/join" className={buttonClass("primary", "lg", "w-full")}>
          Try another code
        </Link>
      </div>
    </PhoneShell>
  );
}
