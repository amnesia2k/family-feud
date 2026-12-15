"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { use } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { buttonClass } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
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
 */
export function PlayerShell({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const pass = useTeamPass(code);
  const info = useQuery(api.participants.joinInfo, pass === undefined ? "skip" : { code, token: pass?.token });
  useApplyLook(info?.look);
  useJoinOpened(code, Boolean(info));

  if (info === null) return <NoRoom code={code} />;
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
