"use client";

import { Podium, type PodiumEntry } from "@/components/ui/podium.tsx";
import { QrCard } from "@/components/ui/qr-card.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import type { TeamSlot } from "@/components/ui/team-palette.ts";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import type { DisplayScreenProps } from "@/platform/shells/screens.ts";
import type { DisplayView, PlayerRow } from "../views.ts";
import { optionStyle, PlayerFace, QuizClock } from "./quiz-parts.tsx";
import { useQuizDisplay } from "./use-quiz.ts";

/** Rows on the standings board between questions. */
const STANDINGS_ROWS = 5;
/** Players listed under the podium at the end. */
const FINAL_ROWS = 8;
/** Podium colours by place: gold-ish sun, blue, coral. Shapes come with them. */
const PODIUM_SLOT: Record<1 | 2 | 3, TeamSlot> = { 1: 3, 2: 2, 3: 1 };
/** Most player chips the lobby shows before "+N more". */
const LOBBY_CHIPS = 40;

/** Quiz Race on the TV. The display shell owns the frame and toolbar. */
export default function QuizRaceDisplay({ room }: DisplayScreenProps) {
  const { view, serverNow } = useQuizDisplay(room);
  const join = useJoinLink(view?.code);
  if (!view) return null;
  return (
    <div className="surface-dark flex h-full flex-col gap-[3vh] px-[6vw] pt-[11vh] pb-[5vh] text-on-scene">
      <header className="flex items-center justify-between gap-[3vw] font-display text-[2.8vh] font-bold text-on-scene/70">
        <span className="tracking-wide uppercase">Quiz Race · {view.packName}</span>
        {view.number > 0 && view.stage !== "final" && (
          <span>
            Question {view.number} of {view.total}
          </span>
        )}
      </header>

      {view.stage === "lobby" && (
        <div className="flex min-h-0 flex-1 items-center gap-[6vw]">
          <QrCard svg={join?.qrSvg ?? null} caption="Scan to join" url={join?.joinUrl} size="tv" />
          <div className="flex min-w-0 flex-1 flex-col gap-[3vh]">
            <h1 className="font-display text-[8vh] leading-none font-bold">Grab your phone!</h1>
            <p className="text-[3.2vh] text-on-scene/80">Everyone plays from their own phone. Faster right answers score more.</p>
            <RoomCode code={view.code} size="tv" />
            <LobbyPlayers players={view.players} />
          </div>
        </div>
      )}

      {view.stage === "question" && view.question && (
        <div className="flex min-h-0 flex-1 flex-col gap-[3vh]">
          <div className="flex items-start justify-between gap-[4vw]">
            <div className="flex min-w-0 flex-col gap-[1.5vh]">
              {view.question.category && <span className="self-start rounded-full bg-accent px-[2vh] py-[0.6vh] font-display text-[2.6vh] font-bold text-on-accent">{view.question.category}</span>}
              <h1 className="font-display text-[6.5vh] leading-tight font-bold text-balance">{view.question.prompt}</h1>
            </div>
            <QuizClock opensAt={view.opensAt} deadline={view.deadline} total={view.question.seconds} serverNow={serverNow} size="16vh" tone="scene" />
          </div>
          <Options view={view} />
          <p className="font-display text-[3.4vh] font-bold text-on-scene/80">
            {view.answeredCount} of {view.players.length} answered
          </p>
        </div>
      )}

      {view.stage === "reveal" && view.question && (
        <div className="flex min-h-0 flex-1 flex-col gap-[3vh]">
          <h1 className="font-display text-[5vh] leading-tight font-bold text-balance">{view.question.prompt}</h1>
          <Options view={view} />
          <Fastest players={view.players} />
        </div>
      )}

      {view.stage === "standings" && (
        <div className="flex min-h-0 flex-1 flex-col gap-[3vh]">
          <h1 className="font-display text-[6vh] leading-none font-bold">Standings</h1>
          <ol className="flex flex-col gap-[1.4vh]" aria-label="Top players">
            {view.players.slice(0, STANDINGS_ROWS).map((p) => (
              <StandingRow key={p.id} player={p} />
            ))}
          </ol>
        </div>
      )}

      {view.stage === "final" && <Final view={view} />}
    </div>
  );
}

function LobbyPlayers({ players }: { players: PlayerRow[] }) {
  if (players.length === 0) return <p className="text-[3vh] text-on-scene/70">Waiting for players…</p>;
  const shown = players.slice(0, LOBBY_CHIPS);
  return (
    <div className="flex flex-col gap-[1.5vh]">
      <p className="font-display text-[3.4vh] font-bold">
        {players.length} player{players.length === 1 ? "" : "s"} in
      </p>
      <ul className="flex flex-wrap gap-[1.2vh]" aria-label="Players">
        {shown.map((p) => (
          <li key={p.id} className="flex items-center gap-[1vh] rounded-full bg-on-scene/10 py-[0.5vh] pr-[2vh] pl-[0.5vh] text-[2.4vh] font-semibold">
            <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-[4.6vh] w-[4.6vh] text-[2.8vh]" />
            {p.name}
          </li>
        ))}
        {players.length > shown.length && <li className="self-center text-[2.4vh] text-on-scene/70">+{players.length - shown.length} more</li>}
      </ul>
    </div>
  );
}

/** The options in a 2×2 grid. After the reveal the right one stays lit and the rest dim, with how many picked each. */
function Options({ view }: { view: DisplayView }) {
  if (!view.question) return null;
  const revealed = view.correct !== null;
  return (
    <ol className="grid min-h-0 flex-1 grid-cols-2 gap-[2vh]">
      {view.question.options.map((option, i) => {
        const style = optionStyle(i);
        const right = view.correct === i;
        return (
          <li
            key={i}
            className={`flex min-h-0 items-center gap-[2.4vh] rounded-[2.4vh] px-[3vh] py-[2vh] transition-opacity duration-[var(--duration-slide)] ${style.fill} ${revealed && !right ? "opacity-35" : ""}`}
            style={{ boxShadow: `0 1vh 0 ${style.edge}` }}
          >
            <TeamShape shape={style.shape} className="h-[7vh] w-[7vh] shrink-0" label={`${style.colour} ${style.shape}`} />
            <span className="min-w-0 flex-1 font-display text-[4.4vh] leading-tight font-bold break-words">{option}</span>
            {revealed && view.counts && (
              <span className="shrink-0 font-display text-[5vh] font-bold tabular-nums" aria-label={`${view.counts[i]} picked this`}>
                {right && <span className="mr-[1vh]">✓</span>}
                {view.counts[i]}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Who scored on this question, best first: the quick ones get a moment on the TV. */
function Fastest({ players }: { players: PlayerRow[] }) {
  const scorers = [...players].filter((p) => (p.gained ?? 0) > 0).sort((a, b) => (b.gained ?? 0) - (a.gained ?? 0)).slice(0, 3);
  if (scorers.length === 0) return <p className="font-display text-[3.4vh] font-bold text-on-scene/80">Nobody got that one!</p>;
  return (
    <ul className="flex flex-wrap items-center gap-[1.6vh]" aria-label="Quickest right answers">
      <li className="font-display text-[3vh] font-bold text-on-scene/70">Quickest:</li>
      {scorers.map((p) => (
        <li key={p.id} className="flex items-center gap-[1vh] rounded-full bg-on-scene/10 py-[0.5vh] pr-[2vh] pl-[0.5vh] text-[2.8vh] font-semibold">
          <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-[5vh] w-[5vh] text-[3vh]" />
          {p.name}
          <span className="font-display font-bold text-accent">+{p.gained}</span>
        </li>
      ))}
    </ul>
  );
}

function StandingRow({ player: p }: { player: PlayerRow }) {
  return (
    <li className="flex items-center gap-[2.4vh] rounded-[2vh] bg-on-scene/[0.08] px-[2.4vh] py-[1.4vh]">
      <span className="w-[5vh] text-center font-display text-[4vh] font-bold tabular-nums opacity-80">{p.rank}</span>
      <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-[7vh] w-[7vh] text-[4.2vh]" />
      <span className="min-w-0 flex-1 truncate font-display text-[4vh] font-bold">{p.name}</span>
      {p.streak >= 2 && <span className="rounded-full bg-accent px-[1.6vh] py-[0.4vh] font-display text-[2.4vh] font-bold text-on-accent">{p.streak} in a row</span>}
      {(p.gained ?? 0) > 0 && <span className="font-display text-[3vh] font-bold text-accent">+{p.gained}</span>}
      <span className="w-[16vh] text-right font-display text-[5.5vh] leading-none font-bold tabular-nums">{p.score}</span>
    </li>
  );
}

function Final({ view }: { view: DisplayView }) {
  // Players are sorted best first, and ties share a place, so the top three by rank stand on the podium.
  const top = view.players.filter((p) => p.rank <= 3).slice(0, 3);
  // Colour by standing position, not by place: three players tied on 1st still get three colours.
  const podium: PodiumEntry[] = top.map((p, i) => ({ slot: PODIUM_SLOT[(i + 1) as 1 | 2 | 3], name: p.name, score: p.score, place: p.rank as 1 | 2 | 3 }));
  const rest = view.players.slice(top.length, FINAL_ROWS);
  if (view.players.length === 0) return <h1 className="font-display text-[7vh] font-bold">Thanks for playing!</h1>;
  return (
    // The podium sizes its text in cqh, so the container is the whole stage area, not a short strip (names came out tiny).
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-[3vh] [container-type:size]">
      <h1 className="font-display text-[6vh] leading-none font-bold">Final results</h1>
      <Podium entries={podium} className="min-h-0 w-[min(80cqw,120cqh)] flex-1" />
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
    </div>
  );
}

