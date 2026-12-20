"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { use } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { QrCard } from "@/components/ui/qr-card.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { TeamAvatarGlyph } from "@/components/ui/team-avatar.tsx";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import { useApplyLook } from "@/features/theme/look.ts";
import { ordinal } from "@/platform/leaderboard.ts";
import { DisplayFrame, DisplayMessage, RoomBoard } from "@/platform/shells/display-shell.tsx";
import { api } from "../../../convex/_generated/api";

type EventBoard = Extract<FunctionReturnType<typeof api.events.display>, { status: "ok" }>;

/** Guests' names shown in the welcome screen's crowd. */
const CROWD_NAMES = 24;

/**
 * Event Mode's TV: the welcome screen with the event's QR code, the board of
 * the game on now, a break card, and the night's leaderboard. The host's
 * event console picks which; the TV just follows.
 */
export function EventDisplay({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const result = useQuery(api.events.display, { eventId: id });
  useApplyLook(result?.status === "ok" ? result.look : undefined);

  if (result?.status === "notFound") return <DisplayMessage title="Event link not found" body="Copy the TV link again from the host's event page." />;
  if (!result) return <LoadingScreen label="Setting up the TV" tone="dark" />;
  if (result.event.screen === "game" && result.current) return <RoomBoard key={result.current.roomId} room={result.current.roomId} />;
  return <DisplayFrame>{() => <EventStage board={result} />}</DisplayFrame>;
}

function EventStage({ board }: { board: EventBoard }) {
  const { event } = board;
  return (
    <div className="surface-dark flex h-full flex-col gap-[3vh] px-[6vw] pt-[11vh] pb-[5vh] text-on-scene">
      <header className="flex items-center justify-between gap-[3vw] font-display text-[2.8vh] font-bold text-on-scene/70">
        <span className="tracking-wide uppercase">{event.name}</span>
        <span>
          {board.guestCount} {board.guestCount === 1 ? "guest" : "guests"} · {board.gamesPlayed} {board.gamesPlayed === 1 ? "game" : "games"} played
        </span>
      </header>
      {event.screen === "results" ? <Results board={board} /> : <Welcome board={board} />}
    </div>
  );
}

/** The welcome and break screens: join here, and who is in so far (or the standings, once games have been played). */
function Welcome({ board }: { board: EventBoard }) {
  const join = useJoinLink(board.event.code);
  const onBreak = board.event.screen === "break" || (board.event.screen === "game" && !board.current);
  const scored = board.board.some((r) => r.points > 0);
  return (
    <div className="flex min-h-0 flex-1 items-center gap-[6vw]">
      <QrCard svg={join?.qrSvg ?? null} caption="Scan to join the party" url={join?.joinUrl} size="tv" />
      <div className="flex min-w-0 flex-1 flex-col gap-[3vh]">
        <h1 className="font-display text-[8vh] leading-none font-bold text-balance">{onBreak ? "Short break" : `Welcome to ${board.event.name}`}</h1>
        <p className="text-[3.2vh] text-on-scene/80">
          {onBreak ? "The next game starts soon. New here? Scan to join." : "Join once on your phone and play every game tonight. Every win adds to the leaderboard."}
        </p>
        <RoomCode code={board.event.code} size="tv" />
        {!onBreak && board.lineup.length > 0 && (
          <p className="font-display text-[3vh] font-bold">
            <span className="text-on-scene/60">Tonight: </span>
            {board.lineup.join(" · ")}
          </p>
        )}
        {scored ? <Standings rows={board.board.slice(0, 5)} /> : <Crowd guests={board.guests} />}
      </div>
    </div>
  );
}

function Crowd({ guests }: { guests: EventBoard["guests"] }) {
  if (guests.length === 0) return <p className="text-[3vh] text-on-scene/60">Waiting for the first guest…</p>;
  return (
    <ul className="flex flex-wrap gap-[1.2vh]" aria-label="Guests">
      {guests.slice(-CROWD_NAMES).map((g) => (
        <li key={g.name} className="rounded-full bg-on-scene/10 px-[2vh] py-[0.8vh] font-display text-[2.6vh] font-bold">
          <TeamAvatarGlyph avatar={g.avatar} className="mr-[0.4em]" />
          {g.name}
        </li>
      ))}
    </ul>
  );
}

/** The night's final leaderboard. */
function Results({ board }: { board: EventBoard }) {
  const [first, ...rest] = board.board;
  if (!first) return <p className="text-[4vh]">No guests joined this event.</p>;
  const winners = board.board.filter((r) => r.rank === 1);
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-[4vh]">
      <p className="font-display text-[3.4vh] font-bold tracking-wide text-accent uppercase">Tonight&apos;s champion{winners.length > 1 ? "s" : ""}</p>
      <h1 className="text-center font-display text-[10vh] leading-none font-bold text-balance">{winners.map((w) => w.name).join(" & ")}</h1>
      <p className="text-[3.4vh] text-on-scene/80">
        {first.points} {first.points === 1 ? "point" : "points"}
      </p>
      <Standings rows={rest.slice(0, 7)} />
    </div>
  );
}

function Standings({ rows }: { rows: EventBoard["board"] }) {
  return (
    <ol className="grid w-full max-w-[90vh] grid-cols-1 gap-[1vh]" aria-label="Leaderboard">
      {rows.map((r) => (
        <li key={r.guestId} className="flex items-center gap-[2vh] rounded-[1.6vh] bg-on-scene/[0.08] px-[2.4vh] py-[1.2vh] font-display font-bold">
          <span className="w-[7vh] text-[3vh] tabular opacity-80">{ordinal(r.rank)}</span>
          <span className="min-w-0 flex-1 truncate text-[3.2vh]">
            <TeamAvatarGlyph avatar={r.avatar} className="mr-[0.4em]" />
            {r.name}
          </span>
          <span className="text-[4vh] tabular">{r.points}</span>
        </li>
      ))}
    </ol>
  );
}
