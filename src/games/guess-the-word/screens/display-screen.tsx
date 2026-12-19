"use client";

import { FinalStage } from "@/components/ui/final-stage.tsx";
import type { PodiumEntry } from "@/components/ui/podium.tsx";
import { QrCard } from "@/components/ui/qr-card.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import type { DisplayScreenProps } from "@/platform/shells/screens.ts";
import type { DisplayView } from "../views.ts";
import { byRank, MODE_COPY, passesLine, PlayerFace, TeamMark, teamName, teamSlot, teamStyle, TurnClock } from "./word-parts.tsx";
import { useWordsDisplay } from "./use-words.ts";

/** Most player chips a team's lobby column shows before "+N more". */
const LOBBY_CHIPS = 12;

/** Guess the Word on the TV. The display shell owns the frame and toolbar. It never knows the word in play. */
export default function GuessTheWordDisplay({ room }: DisplayScreenProps) {
  const { view, serverNow } = useWordsDisplay(room);
  if (!view) return null;
  return (
    <div className="surface-dark flex h-full flex-col gap-[3vh] px-[6vw] pt-[11vh] pb-[5vh] text-on-scene">
      <header className="flex items-center justify-between gap-[3vw] font-display text-[2.8vh] font-bold text-on-scene/70">
        <span className="tracking-wide uppercase">
          Guess the Word · {MODE_COPY[view.mode].name} · {view.packName}
        </span>
        {view.turn > 0 && view.stage !== "final" && (
          <span>
            Round {view.round} of {view.rounds}
          </span>
        )}
      </header>
      {view.stage === "lobby" && <Lobby view={view} />}
      {view.stage === "ready" && <Ready view={view} />}
      {view.stage === "turn" && <Turn view={view} serverNow={serverNow} />}
      {view.stage === "review" && <Review view={view} />}
      {view.stage === "final" && <Final view={view} />}
      {(view.stage === "ready" || view.stage === "turn" || view.stage === "review") && <ScoreStrip view={view} />}
    </div>
  );
}

function Lobby({ view }: { view: DisplayView }) {
  const join = useJoinLink(view.code);
  return (
    <div className="flex min-h-0 flex-1 items-center gap-[5vw]">
      <QrCard svg={join?.qrSvg ?? null} caption="Scan to join" url={join?.joinUrl} size="tv" />
      <div className="flex min-w-0 flex-1 flex-col gap-[3vh]">
        <h1 className="font-display text-[8vh] leading-none font-bold">Grab your phone!</h1>
        <p className="text-[3.2vh] text-on-scene/80">
          Teams take turns. One player gets a word on their phone and {view.mode === "charades" ? "acts it out" : "describes it"}; their team shouts guesses before the clock runs out.
        </p>
        <RoomCode code={view.code} size="tv" />
        <div className="grid gap-[2vh]" style={{ gridTemplateColumns: `repeat(${view.teams.length}, minmax(0, 1fr))` }}>
          {view.teams.map((t) => {
            const players = view.players.filter((p) => p.team === t.team);
            return (
              <div key={t.team} className="flex min-w-0 flex-col gap-[1.2vh] rounded-[2vh] bg-on-scene/[0.08] p-[2vh]">
                <p className="flex items-center gap-[1vh] font-display text-[3vh] font-bold">
                  <TeamMark team={t.team} className="h-[4.4vh] w-[4.4vh]" /> {teamName(t.team)}
                </p>
                {players.length === 0 ? (
                  <p className="text-[2.4vh] text-on-scene/60">Waiting…</p>
                ) : (
                  <ul className="flex flex-col gap-[0.8vh]" aria-label={`${teamName(t.team)} players`}>
                    {players.slice(0, LOBBY_CHIPS).map((p) => (
                      <li key={p.id} className="flex min-w-0 items-center gap-[1vh] text-[2.4vh] font-semibold">
                        <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-[4vh] w-[4vh] text-[2.4vh]" />
                        <span className="truncate">{p.name}</span>
                      </li>
                    ))}
                    {players.length > LOBBY_CHIPS && <li className="text-[2.2vh] text-on-scene/70">+{players.length - LOBBY_CHIPS} more</li>}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Ready({ view }: { view: DisplayView }) {
  if (view.team === null) return null;
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[3vh] text-center">
      <TeamMark team={view.team} className="h-[16vh] w-[16vh]" />
      <h1 className="font-display text-[10vh] leading-none font-bold">{teamName(view.team)}, you&apos;re up!</h1>
      {view.giver ? (
        <p className="flex items-center gap-[1.6vh] font-display text-[4.4vh] font-bold">
          <PlayerFace name={view.giver.name} avatar={view.giver.avatar} seed={view.giver.id} className="h-[7vh] w-[7vh] text-[4vh]" />
          {view.giver.name} {view.mode === "charades" ? "acts" : "gives the clues"}
        </p>
      ) : (
        <p className="text-[3.6vh] text-on-scene/80">Waiting for a player on this team.</p>
      )}
      <p className="max-w-[70vw] text-[3vh] text-pretty text-on-scene/80">
        {MODE_COPY[view.mode].rule} {view.seconds} seconds. Start the clock from your phone when you&apos;re ready.
      </p>
    </div>
  );
}

function Turn({ view, serverNow }: { view: DisplayView; serverNow: () => number }) {
  if (view.team === null) return null;
  const style = teamStyle(view.team);
  const passes = passesLine(view.passes, view.passLimit);
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center gap-[8vw]">
      <TurnClock deadline={view.deadline} total={view.seconds} serverNow={serverNow} size="36vh" />
      <div className="flex flex-col gap-[2.4vh]">
        <p className="flex items-center gap-[1.4vh] font-display text-[4vh] font-bold">
          <TeamMark team={view.team} className="h-[6vh] w-[6vh]" /> {teamName(view.team)}
        </p>
        <div className="flex items-end gap-[2vh]" role="status" aria-label={`${view.turnCorrect} words so far`}>
          <span className={`grid min-w-[22vh] place-items-center rounded-[3vh] px-[3vh] font-display text-[22vh] leading-none font-bold tabular-nums ${style.fill}`} style={{ boxShadow: `0 1.2vh 0 ${style.edge}` }}>
            {view.turnCorrect}
          </span>
          <span className="pb-[2vh] font-display text-[4vh] font-bold text-on-scene/80">so far</span>
        </div>
        {view.giver && (
          <p className="text-[3.4vh] text-on-scene/85">
            The word is on <strong>{view.giver.name}</strong>&apos;s phone. {MODE_COPY[view.mode].giver}!
          </p>
        )}
        {passes && <p className="text-[2.8vh] text-on-scene/70">{passes}</p>}
      </div>
    </div>
  );
}

function Review({ view }: { view: DisplayView }) {
  if (view.team === null) return null;
  const words = view.turnWords ?? [];
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[3vh]">
      <h1 className="flex items-center gap-[2vh] font-display text-[7vh] leading-none font-bold">
        <TeamMark team={view.team} className="h-[8vh] w-[8vh]" />
        {teamName(view.team)} got {view.turnCorrect}!
      </h1>
      {words.length === 0 ? (
        <p className="text-[3.4vh] text-on-scene/75">No words this turn.</p>
      ) : (
        <ul className="flex flex-wrap content-start gap-[1.6vh]" aria-label="This turn's words">
          {words.map((w, i) => (
            <li
              key={i}
              className={`rounded-full px-[3vh] py-[1.2vh] font-display text-[3.6vh] font-bold ${w.correct ? "bg-accent text-on-accent" : "bg-on-scene/10 text-on-scene/60 line-through"}`}
            >
              {w.correct ? "✓ " : ""}
              {w.word}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The team scores along the bottom while turns are played. */
function ScoreStrip({ view }: { view: DisplayView }) {
  return (
    <ol className="flex justify-center gap-[2vw]" aria-label="Scores">
      {view.teams.map((t) => (
        <li
          key={t.team}
          className={`flex items-center gap-[1.4vh] rounded-full py-[0.8vh] pr-[3vh] pl-[0.8vh] font-display text-[3.4vh] font-bold ${t.team === view.team ? "bg-on-scene/20" : "bg-on-scene/[0.07]"}`}
        >
          <TeamMark team={t.team} className="h-[5.4vh] w-[5.4vh]" />
          <span className="text-[2.6vh] text-on-scene/80">{teamStyle(t.team).colour}</span>
          <span className="tabular-nums">{t.score}</span>
        </li>
      ))}
    </ol>
  );
}

function Final({ view }: { view: DisplayView }) {
  const podium: PodiumEntry[] = byRank(view.teams)
    .filter((t) => t.rank <= 3)
    .slice(0, 3)
    .map((t) => ({ slot: teamSlot(t.team), name: teamName(t.team), score: t.score, place: t.rank as 1 | 2 | 3 }));
  const top = view.teams.filter((t) => t.rank === 1);
  const winner = top.length === 1 ? { slot: teamSlot(top[0].team), name: teamName(top[0].team) } : null;
  return (
    // The same end as every game. It sizes itself in cqh, so the container is the whole stage area.
    <div className="flex min-h-0 w-full flex-1 [container-type:size]">
      <FinalStage winner={winner} podium={podium} podiumClassName="w-[min(80cqw,120cqh)]" />
    </div>
  );
}
