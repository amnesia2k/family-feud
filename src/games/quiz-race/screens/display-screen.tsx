"use client";

import { FinalStage } from "@/components/ui/final-stage.tsx";
import type { PodiumEntry } from "@/components/ui/podium.tsx";
import { QrCard } from "@/components/ui/qr-card.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import type { TeamSlot } from "@/components/ui/team-palette.ts";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import { CloudImage } from "@/features/media/cloud-image.tsx";
import type { DisplayScreenProps } from "@/platform/shells/screens.ts";
import type { DisplayView } from "../views.ts";
import { Fastest, JoinPattern, LobbyPlayers, OptionGrid, ResultsChart, StandingRow, TeamStandingRow } from "./display-parts.tsx";
import { PlayerFace, POINTS_BADGE, QuizClock, teamName, teamSlot } from "./quiz-parts.tsx";
import { useQuizDisplay } from "./use-quiz.ts";

/** Rows on the scoreboard between questions. */
const STANDINGS_ROWS = 5;
/** Players listed under the podium at the end. */
const FINAL_ROWS = 8;
/** Podium colours by place in classic mode: sun, blue, coral. Shapes come with them. */
const PODIUM_SLOT: Record<1 | 2 | 3, TeamSlot> = { 1: 3, 2: 2, 3: 1 };

/** Quiz Race on the TV. The display shell owns the frame and toolbar. */
export default function QuizRaceDisplay({ room }: DisplayScreenProps) {
  const { view, serverNow } = useQuizDisplay(room);
  if (!view) return null;
  return (
    <div className="surface-dark flex h-full flex-col gap-[3vh] px-[6vw] pt-[11vh] pb-[5vh] text-on-scene">
      <header className="flex items-center justify-between gap-[3vw] font-display text-[2.8vh] font-bold text-on-scene/70">
        <span className="tracking-wide uppercase">
          Quiz Race · {view.packName}
          {view.mode === "teams" && " · Teams"}
        </span>
        {view.number > 0 && view.stage !== "final" && (
          <span>
            Question {view.number} of {view.total}
          </span>
        )}
      </header>
      {view.stage === "lobby" && <Lobby view={view} />}
      {view.stage === "question" && <Question view={view} serverNow={serverNow} />}
      {view.stage === "reveal" && <Reveal view={view} />}
      {view.stage === "standings" && <Standings view={view} />}
      {view.stage === "final" && <Final view={view} />}
    </div>
  );
}

function Lobby({ view }: { view: DisplayView }) {
  const join = useJoinLink(view.code);
  return (
    <div className="flex min-h-0 flex-1 items-center gap-[6vw]">
      <QrCard svg={join?.qrSvg ?? null} caption="Scan to join" url={join?.joinUrl} size="tv" />
      <div className="flex min-w-0 flex-1 flex-col gap-[3vh]">
        {view.cover && <CloudImage id={view.cover} width="tv" alt="" className="max-h-[22vh] w-auto self-start rounded-[2vh] object-contain" />}
        <h1 className="font-display text-[8vh] leading-none font-bold">Grab your phone!</h1>
        <p className="text-[3.2vh] text-on-scene/80">
          {view.mode === "teams" ? `Phones are split into ${view.teams.length} teams. A team scores its players' average.` : "Everyone plays from their own phone."} Faster right answers score more.
        </p>
        <RoomCode code={view.code} size="tv" />
        {view.pattern && <JoinPattern pattern={view.pattern} pending={view.pendingCount} />}
        <LobbyPlayers players={view.players} mode={view.mode} />
      </div>
    </div>
  );
}

function Question({ view, serverNow }: { view: DisplayView; serverNow: () => number }) {
  const q = view.question;
  if (!q) return null;
  const badge = POINTS_BADGE[q.points];
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[2.4vh]">
      <div className="flex flex-col gap-[1.2vh]">
        {(q.category || badge) && (
          <div className="flex gap-[1vh]">
            {q.category && <span className="rounded-full bg-on-scene/10 px-[2vh] py-[0.6vh] font-display text-[2.6vh] font-bold">{q.category}</span>}
            {badge && <span className="rounded-full bg-accent px-[2vh] py-[0.6vh] font-display text-[2.6vh] font-bold text-on-accent">{badge}</span>}
          </div>
        )}
        <h1 className="font-display text-[6vh] leading-tight font-bold text-balance">{q.prompt}</h1>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-between gap-[3vw]">
        <QuizClock opensAt={view.opensAt} deadline={view.deadline} total={q.seconds} serverNow={serverNow} size="16vh" tone="scene" />
        <div className="flex h-full min-h-0 min-w-0 flex-1 items-center justify-center">
          {q.image && <CloudImage id={q.image} width="tv" alt="" className="h-full max-h-full w-auto max-w-full rounded-[2vh] object-contain" />}
        </div>
        <div className="flex w-[16vh] flex-col items-center font-display font-bold" role="status" aria-label={`${view.answeredCount} of ${view.players.length} answered`}>
          <span className="text-[9vh] leading-none tabular-nums">{view.answeredCount}</span>
          <span className="text-[2.6vh] text-on-scene/75">answers</span>
        </div>
      </div>
      <OptionGrid view={view} compact={!!q.image} />
    </div>
  );
}

function Reveal({ view }: { view: DisplayView }) {
  if (!view.question) return null;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[2.4vh]">
      <h1 className="font-display text-[5vh] leading-tight font-bold text-balance">{view.question.prompt}</h1>
      <ResultsChart view={view} />
      <OptionGrid view={view} compact />
      <Fastest players={view.players} />
    </div>
  );
}

function Standings({ view }: { view: DisplayView }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[3vh]">
      <h1 className="font-display text-[6vh] leading-none font-bold">Scoreboard</h1>
      {view.mode === "teams" ? (
        <ol className="flex flex-col gap-[1.4vh]" aria-label="Teams">
          {view.teams.map((t) => (
            <TeamStandingRow key={t.team} team={t} />
          ))}
        </ol>
      ) : (
        <ol className="flex flex-col gap-[1.4vh]" aria-label="Top players">
          {view.players.slice(0, STANDINGS_ROWS).map((p) => (
            <StandingRow key={p.id} player={p} />
          ))}
        </ol>
      )}
    </div>
  );
}

function podiumEntries(view: DisplayView): PodiumEntry[] {
  if (view.mode === "teams") {
    return view.teams
      .filter((t) => t.rank <= 3 && t.members > 0)
      .slice(0, 3)
      .map((t) => ({ slot: teamSlot(t.team), name: teamName(t.team), score: t.score, place: t.rank as 1 | 2 | 3 }));
  }
  // Players are sorted best first, and ties share a place, so the top three by rank stand on the podium.
  // Colour by standing position, not by place: three players tied on 1st still get three colours.
  return view.players
    .filter((p) => p.rank <= 3)
    .slice(0, 3)
    .map((p, i) => ({ slot: PODIUM_SLOT[(i + 1) as 1 | 2 | 3], name: p.name, score: p.score, place: p.rank as 1 | 2 | 3 }));
}

function Final({ view }: { view: DisplayView }) {
  if (view.players.length === 0) return <h1 className="font-display text-[7vh] font-bold">Thanks for playing!</h1>;
  const podium = podiumEntries(view);
  const rest = view.mode === "teams" ? [] : view.players.slice(podium.length, FINAL_ROWS);
  return (
    // The same end as every game. It sizes itself in cqh, so the container is the whole stage area, not a short strip (names came out tiny).
    <div className="flex min-h-0 w-full flex-1 [container-type:size]">
      <FinalStage winner={finalWinner(view)} podium={podium} podiumClassName="w-[min(80cqw,120cqh)]">
        {rest.length > 0 && (
          <ol className={`grid w-full gap-x-[3vh] gap-y-[1.2vh] ${rest.length > 2 ? "grid-cols-2" : "mx-auto max-w-[80vh] grid-cols-1"}`} aria-label="Everyone else">
            {rest.map((p) => (
              <li key={p.id} className="flex items-center gap-[1.6vh] rounded-[1.6vh] bg-on-scene/[0.08] px-[2vh] py-[0.8vh] text-[2.8vh]">
                <span className="w-[4vh] text-center font-display font-bold tabular-nums opacity-70">{p.rank}</span>
                <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-[4.6vh] w-[4.6vh] text-[2.8vh]" />
                <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                <span className="font-display font-bold tabular-nums">{p.score}</span>
              </li>
            ))}
          </ol>
        )}
      </FinalStage>
    </div>
  );
}

/** The one team or player in first place, or null when first is shared. */
function finalWinner(view: DisplayView): { slot: TeamSlot; name: string } | null {
  if (view.mode === "teams") {
    const top = view.teams.filter((t) => t.rank === 1 && t.members > 0);
    return top.length === 1 ? { slot: teamSlot(top[0].team), name: teamName(top[0].team) } : null;
  }
  const top = view.players.filter((p) => p.rank === 1);
  return top.length === 1 ? { slot: PODIUM_SLOT[1], name: top[0].name } : null;
}
