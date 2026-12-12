"use client";

import { QrCard } from "@/components/ui/qr-card.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import type { DisplayScreenProps } from "@/platform/shells/screens.ts";
import type { DisplayView } from "../views.ts";
import { Countdown, LETTERS, PlayerFace, TallyBars } from "./poll-parts.tsx";
import { usePollDisplay } from "./use-poll.ts";

/** Players shown on the final leaderboard. */
const TOP_PLAYERS = 5;

/** Quick Poll on the TV. The display shell owns the frame and toolbar; this game makes no sounds yet. */
export default function QuickPollDisplay({ room }: DisplayScreenProps) {
  const { view, serverNow } = usePollDisplay(room);
  const join = useJoinLink(view?.code);
  if (!view) return null;
  return (
    <div className="surface-dark flex h-full flex-col gap-[4vh] px-[6vw] pt-[12vh] pb-[6vh] text-on-scene">
      <p className="font-display text-[3vh] font-bold tracking-wide text-on-scene/70 uppercase">Quick Poll{view.round > 0 && ` · Poll ${view.round}`}</p>
      {view.stage === "lobby" && (
        <div className="flex flex-1 items-center gap-[6vw]">
          <QrCard svg={join?.qrSvg ?? null} caption="Scan to join" url={join?.joinUrl} size="tv" />
          <div className="flex flex-col gap-[3vh]">
            <h1 className="font-display text-[8vh] leading-none font-bold">Grab your phone!</h1>
            <RoomCode code={view.code} size="tv" />
            <Players view={view} />
          </div>
        </div>
      )}
      {view.stage === "voting" && view.poll && (
        <div className="flex flex-1 flex-col gap-[4vh]">
          <div className="flex items-start justify-between gap-[4vw]">
            <h1 className="font-display text-[7vh] leading-tight font-bold text-balance">{view.poll.question}</h1>
            <Countdown deadline={view.deadline} total={view.poll.seconds} serverNow={serverNow} size="16vh" />
          </div>
          <ol className="grid grid-cols-2 gap-[2vh]">
            {view.poll.options.map((o, i) => (
              <li key={i} className="rounded-[2vh] bg-on-scene/10 px-[3vh] py-[2vh] font-display text-[4.5vh] font-bold">
                {LETTERS[i]}. {o}
              </li>
            ))}
          </ol>
          <p className="text-[3.5vh] text-on-scene/80">
            {view.votedCount} of {view.players.length} voted
          </p>
          <Players view={view} votedOnly />
        </div>
      )}
      {(view.stage === "revealed" || view.stage === "finished") && view.poll && view.tally && (
        <div className="grid flex-1 grid-cols-[3fr_2fr] gap-[5vw] text-[3.5vh]">
          <div className="flex flex-col gap-[3vh]">
            <h1 className="font-display text-[6vh] leading-tight font-bold text-balance">{view.stage === "finished" ? "Final results" : view.poll.question}</h1>
            <TallyBars options={view.poll.options} tally={view.tally} favourites={view.favourites} tone="scene" />
          </div>
          <Leaderboard view={view} />
        </div>
      )}
    </div>
  );
}

function Players({ view, votedOnly = false }: { view: DisplayView; votedOnly?: boolean }) {
  const shown = votedOnly ? view.players.filter((p) => p.voted) : view.players;
  if (shown.length === 0) return <p className="text-[3vh] text-on-scene/70">{votedOnly ? "Waiting for votes…" : "Waiting for players…"}</p>;
  return (
    <ul className="flex flex-wrap gap-[1.5vh]" aria-label="Players">
      {shown.map((p) => (
        <li key={p.id} className="flex items-center gap-[1vh] rounded-full bg-on-scene/10 py-[0.6vh] pr-[2vh] pl-[0.6vh] text-[2.6vh] font-semibold">
          <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-[5vh] w-[5vh] text-[3vh]" />
          {p.name}
        </li>
      ))}
    </ul>
  );
}

function Leaderboard({ view }: { view: DisplayView }) {
  return (
    <ol className="flex flex-col gap-[1.5vh]" aria-label="Leaderboard">
      {view.players.slice(0, TOP_PLAYERS).map((p) => (
        <li key={p.id} className="flex items-center gap-[2vh] rounded-[2vh] bg-on-scene/10 px-[2vh] py-[1.2vh]">
          <span className="w-[4vh] font-display font-bold tabular-nums">{p.rank}</span>
          <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-[6vh] w-[6vh] text-[3.5vh]" />
          <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
          <span className="font-display text-[4.5vh] font-bold tabular-nums">{p.score}</span>
        </li>
      ))}
    </ol>
  );
}
