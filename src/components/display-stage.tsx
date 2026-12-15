"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import { countUp, gsap, MOTION_OK, useGSAP } from "@/components/celebrate.tsx";
import { Board, Stage, StrikeBoxes, StrikeMark, TEAM_SLOT, TeamPanel, Tile, ValueBox, teamNumber } from "@/components/board.tsx";
import { SiteIcon } from "@/components/site-icon";
import { Celebration } from "@/components/ui/celebration.tsx";
import { type PhaseCard, PhaseTransition } from "@/components/ui/phase-transition.tsx";
import { Podium, type PodiumEntry } from "@/components/ui/podium.tsx";
import { QrCard } from "@/components/ui/qr-card.tsx";
import { RevealTile } from "@/components/ui/reveal-tile.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { ScoreCounter } from "@/components/ui/score-counter.tsx";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TeamAvatarGlyph } from "@/components/ui/team-avatar.tsx";
import { TimerRing } from "@/components/ui/timer-ring.tsx";
import { secondsLeft } from "@/features/game/clock.ts";
import { DURATION, EASE } from "@/lib/motion.ts";
import type { Cue, TeamId } from "@/games/survey-says/types.ts";
import type { PublicFmRow, PublicView } from "@/games/survey-says/views.ts";

export interface JoinInfo {
  joinUrl: string;
  qrSvg: string;
}

const other = (t: TeamId): TeamId => (t === "A" ? "B" : "A");
const TEAMS = ["A", "B"] as const;

/** A solid lower edge under a stage piece, in the given CSS colour. */
const pieceEdge = (colour: string) => ({ boxShadow: `0 0.6cqh 0 ${colour}` });

/**
 * Everything the projected board shows, from a public snapshot. Pure
 * presentation: the live page and the fixtures page both render this.
 *
 * Layout: a top bar (game name, round, strike boxes), one focal point in the
 * middle (the board, the timer or the podium), and the two team score panels
 * along the bottom. Everything sits inside a 5% safe area, because TVs crop
 * their edges.
 */
export function DisplayStage({
  view,
  now,
  join,
  cue,
  className = "h-full w-full",
}: {
  view: PublicView;
  now: number;
  join: JoinInfo | null;
  cue: Cue | null;
  className?: string;
}) {
  const fmPlaying = !!view.fastMoney && view.stage !== "final";
  const highlight = activeTeams(view);
  const showScores = view.stage !== "lobby" && view.stage !== "final" && view.stage !== "fmSetup" && !fmPlaying;
  const phase = phaseOf(view);
  return (
    <Stage className={className}>
      <div className="flex h-full flex-col gap-[2.4cqh] px-[5cqw] py-[4cqh]">
        <TopBar view={view} />
        <div className="flex min-h-0 flex-1 flex-col">
          {view.stage === "lobby" ? (
            <Lobby view={view} join={join} />
          ) : view.stage === "final" ? (
            <Final view={view} />
          ) : fmPlaying ? (
            <FastMoney view={view} now={now} />
          ) : view.stage === "fmSetup" ? (
            <FastMoneyIntro view={view} />
          ) : (
            <MainBoard view={view} now={now} />
          )}
        </div>
        {showScores && (
          <footer className="grid shrink-0 grid-cols-2 gap-[3cqw]">
            {TEAMS.map((t) => (
              <TeamPanel key={t} team={t} name={teamLabel(view, t)} score={view.teams[t].score} active={highlight[t].active} tag={highlight[t].tag} avatar={view.teams[t].avatar} />
            ))}
          </footer>
        )}
      </div>
      <PhaseTransition phaseKey={phase.key} card={phase.card} />
      <CueOverlay cue={cue} view={view} />
    </Stage>
  );
}

function teamLabel(view: PublicView, t: TeamId) {
  return view.teams[t].named === false ? `Team ${teamNumber(t)}` : view.teams[t].name;
}

function multiplierLabel(m: number) {
  if (m === 2) return "Double points";
  if (m === 3) return "Triple points";
  return `${m}× points`;
}

/** The segment of the show on screen, and the title card that cuts to it. */
function phaseOf(view: PublicView): { key: string; card: PhaseCard } {
  const r = view.round;
  const fm = view.fastMoney;
  if (view.stage === "lobby") return { key: "lobby", card: { title: "Get ready!" } };
  // The final screen makes its own entrance (title slam, podium rising), so it cuts in with no card.
  if (view.stage === "final") return { key: "final", card: { title: "" } };
  if (view.stage === "fmSetup" && view.winner) {
    return { key: "fast-money", card: { title: "Fast Money", subtitle: view.teams[view.winner].name, slot: TEAM_SLOT[view.winner] } };
  }
  if (fm) return { key: `fast-money-${fm.turn}`, card: { title: `Player ${fm.turn + 1}`, subtitle: fm.players[fm.turn], slot: TEAM_SLOT[fm.team] } };
  if (view.suddenDeath) return { key: "sudden-death", card: { title: "Sudden Death", subtitle: "Find the No. 1 answer" } };
  if (r) return { key: `round-${r.index}`, card: { title: `Round ${r.index + 1}`, subtitle: r.multiplier > 1 ? multiplierLabel(r.multiplier) : view.title } };
  return { key: view.stage, card: { title: "" } };
}

function TopBar({ view }: { view: PublicView }) {
  const r = view.round;
  const right =
    view.stage === "lobby"
      ? "Waiting for teams"
      : view.stage === "final"
        ? "Final scores"
        : r
        ? `Round ${r.index + 1} of ${view.rounds}`
        : view.suddenDeath
          ? "Sudden Death"
          : view.fastMoney || view.stage === "fmSetup"
            ? "Fast Money"
            : "";
  return (
    <header className="flex h-[8cqh] shrink-0 items-center justify-between gap-[3cqw]">
      <div className="flex min-w-0 items-center gap-[1.8cqh]">
        <span className="shrink-0 rounded-[1.4cqh] bg-accent px-[2cqh] py-[0.6cqh] font-display text-[3.4cqh] leading-tight font-bold text-on-accent" style={pieceEdge("var(--color-accent-edge)")}>
          Survey Says
        </span>
        <span className="line-clamp-1 font-display text-[3.2cqh] font-bold text-on-scene/80">{view.title}</span>
      </div>
      <div className="flex shrink-0 items-center gap-[2cqw]">
        {r && r.multiplier > 1 && (
          <span className="rounded-full bg-brand px-[2cqh] py-[0.5cqh] font-display text-[2.8cqh] font-bold text-on-brand" style={pieceEdge("var(--color-brand-edge)")}>
            {multiplierLabel(r.multiplier)}
          </span>
        )}
        {right && <span className="font-display text-[3.2cqh] font-bold text-on-scene/85">{right}</span>}
        {(r || view.suddenDeath) && <StrikeBoxes count={r?.strikes ?? 0} />}
      </div>
    </header>
  );
}

/** Which team panel to light up, and the tag above its name. */
function activeTeams(view: PublicView): Record<TeamId, { active: boolean; tag: string | null }> {
  const out: Record<TeamId, { active: boolean; tag: string | null }> = { A: { active: false, tag: null }, B: { active: false, tag: null } };
  const r = view.round;
  const sd = view.suddenDeath;
  const buzzer = r?.buzzer ?? sd?.buzzer ?? null;
  const set = (t: TeamId | null | undefined, tag: string) => {
    if (t) out[t] = { active: true, tag };
  };
  if ((view.stage === "faceoff" || (view.stage === "suddenDeath" && !sd?.winner && !sd?.exhausted)) && buzzer) {
    if (buzzer.answering) set(buzzer.answering, buzzer.buzzed === buzzer.answering ? "Buzzed first" : "Answering");
    else if (buzzer.buzzed) set(buzzer.buzzed, "Buzzed first");
  } else if (view.stage === "playOrPass") set(r?.faceoffWinner, "Won face-off");
  else if (view.stage === "play") set(r?.control, "Playing");
  else if (view.stage === "steal" && r?.control) set(other(r.control), "Stealing");
  else if (view.stage === "roundResult") set(r?.awardedTo, `+${r?.awardedPoints ?? 0}`);
  else if (sd?.winner) set(sd.winner, sd.awardedPoints ? `+${sd.awardedPoints}` : "Winner");
  return out;
}

/** The winning team at the end: the declared winner, else the higher score. */
export function finalLeader(view: { winner: TeamId | null; teams: Record<TeamId, { score: number }> }): TeamId | null {
  if (view.winner) return view.winner;
  if (view.teams.A.score === view.teams.B.score) return null;
  return view.teams.A.score > view.teams.B.score ? "A" : "B";
}

// ---------- Lobby ----------

function Lobby({ view, join }: { view: PublicView; join: JoinInfo | null }) {
  const host = join ? join.joinUrl.replace(/^https?:\/\//, "").replace(/\/join\/.*$/, "") : "";
  const joinAddress = `${host || "this site"}/join`;
  return (
    <div className="grid h-full grid-cols-[auto_minmax(0,1fr)] items-center gap-[5cqw]">
      <QrCard svg={join?.qrSvg ?? null} caption="Scan to join" url={joinAddress} size="tv" />
      <div className="flex min-w-0 flex-col gap-[2.4cqh]">
        <h1 className="font-display text-[9cqh] leading-none font-bold">Get ready!</h1>
        <p className="text-[3.4cqh] leading-snug text-on-scene/80">
          One phone per team: scan the code, then name your team. No camera? Go to <span className="font-bold text-on-scene">{joinAddress}</span> and enter
        </p>
        {/* RoomCode's tv size is in vh; on the stage we size its tiles to the stage box instead, so fixture frames match the TV. */}
        <div className="[&>span]:gap-[1.2cqh] [&>span>span]:h-[13cqh] [&>span>span]:w-[9.6cqh] [&>span>span]:text-[8.4cqh]">
          <RoomCode code={view.code} size="tv" />
        </div>
        <div className="grid grid-cols-2 gap-[2cqw]">
          {TEAMS.map((t) => (
            <TeamJoinCard key={t} view={view} team={t} />
          ))}
        </div>
        <p className="text-[2.8cqh] text-on-scene/70">
          {view.rules.multipliers.length} rounds ({view.rules.multipliers.map((m) => `${m}×`).join(", ")}) · first to {view.rules.target}
          {view.rules.canPlayOnAfterTarget ? " (the moderator may play on)" : ""}
          {view.prize && (
            <>
              {" "}
              · Fast Money prize: <span className="font-bold text-on-scene">{view.prize}</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/** A team's seat in the lobby: empty until a phone claims it, then it pops in with the team's name. */
function TeamJoinCard({ view, team }: { view: PublicView; team: TeamId }) {
  const style = TEAM_STYLE[TEAM_SLOT[team]];
  const t = view.teams[team];
  const status = !t.claimed ? "Waiting to join" : t.connected ? "Joined" : "Phone offline";
  return (
    <motion.div
      key={t.claimed ? "in" : "out"}
      className={`flex min-w-0 items-center gap-[2cqh] rounded-[2.4cqh] px-[2cqh] py-[1.4cqh] ${t.claimed ? style.fill : "bg-on-scene/[0.06] text-on-scene/70"}`}
      style={t.claimed ? pieceEdge(style.edge) : { boxShadow: "inset 0 0 0 0.3cqh color-mix(in srgb, var(--color-on-scene) 18%, transparent)" }}
      initial={!t.claimed ? false : { scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: DURATION.pop, ease: EASE.pop }}
    >
      <span className={`grid h-[8cqh] w-[8cqh] shrink-0 place-items-center rounded-[1.6cqh] ${t.claimed ? "bg-on-scene/20" : style.fill}`}>
        <TeamShape shape={style.shape} className="h-[5cqh] w-[5cqh]" label={`${style.colour} ${style.shape}`} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-display text-[3.6cqh] leading-tight font-bold">
          {t.claimed && <TeamAvatarGlyph avatar={t.avatar} className="mr-[0.3em]" />}
          {teamLabel(view, team)}
        </span>
        <span className="text-[2.4cqh] font-semibold opacity-85">{status}</span>
      </span>
    </motion.div>
  );
}

// ---------- Main board, face-off, steals, Sudden Death ----------

function MainBoard({ view, now }: { view: PublicView; now: number }) {
  const r = view.round;
  const sd = view.suddenDeath;
  const name = (t: TeamId | null | undefined) => (t ? view.teams[t].name : "");
  const buzzer = r?.buzzer ?? sd?.buzzer ?? null;
  // The moderator is writing the next Sudden Death question.
  const awaitingSd = !!sd && sd.exhausted && !sd.winner;
  // The moderator reads the question aloud before showing it.
  const promptHidden = !awaitingSd && !(r?.promptShown ?? sd?.promptShown ?? true);

  let status = "";
  let statusTone: "plain" | "accent" = "plain";
  // The team the status line is about, so its shape rides along with the words.
  let statusTeam: TeamId | null = null;
  const faceoffLive = (view.stage === "faceoff" || (view.stage === "suddenDeath" && !sd?.winner && !sd?.exhausted)) && buzzer;
  if (faceoffLive) {
    if (buzzer.open) status = "Buzzers open!";
    else if (buzzer.downLine && buzzer.answering) {
      status = `Down the line: ${name(buzzer.answering)} answer next`;
      statusTeam = buzzer.answering;
    } else if (buzzer.buzzed) {
      const answering = buzzer.answering && buzzer.answering !== buzzer.buzzed ? buzzer.answering : null;
      status = answering ? `${name(answering)} answer next` : `${name(buzzer.buzzed)} buzzed first`;
      statusTeam = answering ?? buzzer.buzzed;
    } else status = "Face-off. Get ready to buzz";
  } else if (sd?.exhausted && !sd.winner) status = "Next question coming up";
  else if (view.stage === "playOrPass" && r?.faceoffWinner) {
    status = `${name(r.faceoffWinner)}: play or pass?`;
    statusTeam = r.faceoffWinner;
  } else if (view.stage === "play" && r?.control) {
    status = `${name(r.control)} playing the board`;
    statusTeam = r.control;
  } else if (view.stage === "steal" && r?.control) {
    status = `${name(other(r.control))}: one guess to steal`;
    statusTone = "accent";
    statusTeam = other(r.control);
  } else if (view.stage === "roundResult" && r?.awardedTo) {
    status = `${r.steal?.success ? "Stolen! " : r.steal ? "Steal missed. " : ""}${name(r.awardedTo)} win ${r.awardedPoints} points`;
    if (view.winner === r.awardedTo) status += ` and reach ${view.target}!`;
    else if (view.winner) status += `. ${name(view.winner)} lead past ${view.target}!`;
    statusTone = "accent";
    statusTeam = r.awardedTo;
  } else if (sd?.winner) {
    status = `${name(sd.winner)} win Sudden Death!`;
    statusTone = "accent";
    statusTeam = sd.winner;
  }

  return (
    <div className="flex h-full flex-col gap-[2.2cqh]">
      <div className="flex flex-col items-center gap-[1.2cqh]">
        {sd && (
          <span className="rounded-full bg-strike-solid px-[2.4cqh] py-[0.6cqh] font-display text-[2.8cqh] font-bold text-on-scene" style={pieceEdge("var(--color-strike-edge)")}>
            Sudden Death · find the No. 1 answer
          </span>
        )}
        {promptHidden ? (
          <h1 className="text-center font-display text-[5.6cqh] leading-tight font-bold text-on-scene/60 italic">Listen to the question…</h1>
        ) : (
          <h1 className="line-clamp-2 max-w-[80cqw] text-center font-display text-[5.6cqh] leading-[1.12] font-bold text-balance break-words">
            {awaitingSd ? "Sudden Death continues…" : (r?.prompt ?? sd?.prompt)}
          </h1>
        )}
      </div>
      <div className="min-h-0 flex-1">
        {r && (
          // The board itself: a raised panel, like the scoreboard on a game-show set.
          <div className="h-full rounded-[3cqh] bg-scene p-[2cqh]" style={{ boxShadow: "0 1cqh 0 rgb(0 0 0 / 0.3), inset 0 0 0 0.3cqh color-mix(in srgb, var(--color-on-scene) 10%, transparent)" }}>
            <Board tiles={r.tiles} />
          </div>
        )}
        {sd && !awaitingSd && (
          <div className="flex h-full items-center justify-center">
            <div className="h-[16cqh] w-[64%]">
              <Tile size="hero" tile={sd.top ? { rank: 1, revealed: true, ...sd.top } : { rank: 1, revealed: false }} />
            </div>
          </div>
        )}
      </div>
      <div className="flex min-h-[8cqh] shrink-0 items-center justify-center gap-[2cqw]">
        {view.clock && <AnswerClockBadge clock={view.clock} now={now} />}
        {status && <StatusPill text={status} tone={statusTone} team={statusTeam} />}
        {r && r.pot > 0 && (
          <span className="rounded-full bg-on-scene/10 px-[2.4cqh] py-[1cqh] text-[3cqh] font-semibold text-on-scene/85">
            Pot <ScoreCounter value={r.pot} className="font-display font-bold text-on-scene" />
          </span>
        )}
      </div>
    </div>
  );
}

/** The one line that says what is happening now, with the team's shape when it's about a team. */
function StatusPill({ text, tone, team }: { text: string; tone: "plain" | "accent"; team: TeamId | null }) {
  const style = team ? TEAM_STYLE[TEAM_SLOT[team]] : null;
  return (
    <p
      className={`flex items-center gap-[1.4cqh] rounded-full px-[3cqh] py-[1cqh] text-center font-display text-[3.6cqh] leading-tight font-bold ${tone === "accent" ? "bg-accent text-on-accent" : "bg-on-scene/10 text-on-scene"}`}
      style={tone === "accent" ? pieceEdge("var(--color-accent-edge)") : undefined}
      aria-live="polite"
    >
      {style && (
        <span className={`grid h-[5cqh] w-[5cqh] shrink-0 place-items-center rounded-full ${style.fill}`}>
          <TeamShape shape={style.shape} className="h-[3cqh] w-[3cqh]" />
        </span>
      )}
      {text}
    </p>
  );
}

/** A loud red "Time!" piece, for any clock that has run out. */
function TimeUp({ className }: { className: string }) {
  return (
    <div
      className={`grid place-items-center rounded-full bg-strike-solid font-display leading-none font-bold text-on-scene ${className}`}
      style={{ boxShadow: "0 0.8cqh 0 var(--color-strike-edge), 0 0 5cqh color-mix(in srgb, var(--color-strike) 55%, transparent)" }}
      role="timer"
      aria-label="Time is up"
    >
      Time!
    </div>
  );
}

/** A countdown ring on a paper disc, so the ring's paper-and-ink colours read in both modes. */
function ClockDisc({ left, total, size }: { left: number; total: number; size: string }) {
  return (
    <span className="grid place-items-center rounded-full bg-paper p-[4%]" style={{ width: size, height: size, boxShadow: "0 0.8cqh 0 rgb(0 0 0 / 0.35)" }}>
      <TimerRing secondsLeft={left} totalSeconds={total} size={`calc(${size} * 0.92)`} />
    </span>
  );
}

/** The moderator's answer clock: counts down, turns red near the end, then shows Time! until reset. */
function AnswerClockBadge({ clock, now }: { clock: NonNullable<PublicView["clock"]>; now: number }) {
  const running = clock.deadline !== null;
  if (!running && !clock.expired) return null;
  const left = running ? secondsLeft(clock.deadline, now) : 0;
  if (!running || left === 0) return <TimeUp className="h-[11cqh] min-w-[11cqh] px-[2cqh] text-[4cqh]" />;
  return <ClockDisc left={left} total={clock.seconds} size="11cqh" />;
}

// ---------- Fast Money ----------

function FastMoneyIntro({ view }: { view: PublicView }) {
  const w = view.winner!;
  const style = TEAM_STYLE[TEAM_SLOT[w]];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-[4cqh] text-center">
      <span className={`flex items-center gap-[2cqh] rounded-[2.4cqh] px-[3cqh] py-[1.2cqh] font-display text-[4.8cqh] font-bold ${style.fill}`} style={pieceEdge(style.edge)}>
        <TeamShape shape={style.shape} className="h-[5cqh] w-[5cqh]" label={`${style.colour} ${style.shape}`} />
        {view.teams[w].name}
      </span>
      <h1 className="font-display text-[15cqh] leading-none font-bold text-accent">Fast Money</h1>
      <p className="max-w-[70cqw] text-[3.8cqh] leading-snug text-on-scene/85">
        Two players. Five questions. {view.rules.fastMoneyTarget} points or more wins{view.prize ? `: ${view.prize}` : "."}
      </p>
    </div>
  );
}

function FastMoney({ view, now }: { view: PublicView; now: number }) {
  const fm = view.fastMoney!;
  const player = fm.players[fm.turn];
  const style = TEAM_STYLE[TEAM_SLOT[fm.team]];

  if (view.stage === "fmTurn") {
    const running = fm.status === "running";
    const left = running ? secondsLeft(fm.deadline, now) : fm.status === "ready" ? fm.seconds : 0;
    return (
      <div className="flex h-full flex-col items-center justify-center gap-[3cqh] text-center">
        <p className="flex items-center gap-[2cqh] font-display text-[5cqh] leading-tight font-bold">
          <span className={`grid h-[7cqh] w-[7cqh] place-items-center rounded-[1.6cqh] ${style.fill}`} style={pieceEdge(style.edge)}>
            <TeamShape shape={style.shape} className="h-[4.4cqh] w-[4.4cqh]" label={`${style.colour} ${style.shape}`} />
          </span>
          {player} <span className="font-semibold text-on-scene/70">· Player {fm.turn + 1}</span>
        </p>
        {fm.status === "done" || (running && left === 0) ? <TimeUp className="h-[46cqh] w-[46cqh] text-[14cqh]" /> : <ClockDisc left={left} total={fm.seconds} size="46cqh" />}
        <p className="text-[3.6cqh] text-on-scene/85">
          {fm.status === "ready" ? `${fm.seconds} seconds. The clock starts after the first question.` : fm.status === "running" ? "seconds left" : "Time!"}
        </p>
      </div>
    );
  }

  // Scoring and reveal: five aligned rows and a prominent combined total.
  const rows = fm.rows[fm.turn];
  const p1Total = fm.totals[0];
  return (
    <div className="grid h-full min-h-0 grid-cols-[1fr_36cqh] gap-[4cqw]">
      <div className="flex min-h-0 flex-col gap-[1.6cqh]">
        <p className="font-display text-[4cqh] font-bold">
          {player}&apos;s answers {view.stage === "fmJudge" && <span className="font-semibold text-on-scene/70">· scoring…</span>}
        </p>
        <div className="grid min-h-0 flex-1 grid-rows-5 gap-[1.6cqh]">
          {rows.map((row, i) => (
            <FmRow key={i} rank={i + 1} row={row} question={fm.questions[i]} />
          ))}
        </div>
      </div>
      <div className="flex flex-col justify-center gap-[2.4cqh]">
        {fm.turn === 1 && p1Total !== null && <ValueBox label={fm.players[0]} value={<ScoreCounter value={p1Total} />} />}
        <div
          className={`flex flex-col items-center rounded-[2.6cqh] px-[2cqh] py-[2.4cqh] ${fm.won ? "bg-accent text-on-accent" : "bg-on-scene/[0.08]"}`}
          style={fm.won ? pieceEdge("var(--color-accent-edge)") : { boxShadow: "inset 0 0 0 0.3cqh color-mix(in srgb, var(--color-on-scene) 14%, transparent)" }}
        >
          <span className="text-[2.6cqh] font-bold tracking-wide uppercase">Combined</span>
          <span className="font-display text-[13cqh] leading-none font-bold tabular">{fm.combined === null ? "–" : <ScoreCounter value={fm.combined} />}</span>
          <span className="text-[2.8cqh] font-bold">of {fm.fmTarget}</span>
        </div>
        {fm.won && <p className="text-center font-display text-[4.4cqh] leading-tight font-bold text-accent">{fm.fmTarget} reached!</p>}
      </div>
    </div>
  );
}

/** One Fast Money row: the question on the left, the player's answer flipping over on the right. */
function FmRow({ rank, row, question }: { rank: number; row: PublicFmRow; question?: string }) {
  const answer = <RevealTile rank={rank} revealed={row.revealStep > 0} label={row.text} points={row.revealStep === 2 ? row.points : undefined} />;
  if (!question) return answer;
  return (
    <div className="grid min-h-0 grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-stretch gap-[2cqh]">
      <p className="line-clamp-2 self-center text-[3cqh] leading-tight font-semibold text-on-scene/85 break-words">{question}</p>
      {answer}
    </div>
  );
}

// ---------- Final ----------

function Final({ view }: { view: PublicView }) {
  const fm = view.fastMoney;
  const w = finalLeader(view);
  const fmUnfinished = view.endedEarly && fm && fm.won === null;
  const root = useRef<HTMLDivElement>(null);
  const entries: PodiumEntry[] = TEAMS.map((t) => ({ slot: TEAM_SLOT[t], name: teamLabel(view, t), score: view.teams[t].score, place: !w || w === t ? 1 : 2 }));

  // The big reveal on the TV: the title slams in, a shine crosses the winner, then the Fast Money tally.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        // Only animate what is on screen: a tie has no shine and a game without
        // Fast Money has no tally, and GSAP warns about every empty target.
        const hasShine = w !== null;
        const hasFm = fm !== null;
        const hasBar = fm?.won === true;
        tl.from(q(".f-icon"), { yPercent: -300, scale: 0.4, rotation: -30, opacity: 0, duration: 0.9, ease: "bounce.out" })
          .from(q(".f-label"), { letterSpacing: "1em", opacity: 0, duration: 0.6 }, "-=0.3")
          .from(q(".f-name"), { scale: 2.4, opacity: 0, duration: 0.55, ease: "expo.out" }, "-=0.2")
          // A little camera shake as the name lands.
          .to(root.current, { x: 10, duration: 0.05, repeat: 5, yoyo: true, ease: "none" }, "-=0.35")
          .set(root.current, { x: 0 });
        if (hasShine) tl.fromTo(q(".f-shine"), { xPercent: 0, opacity: 1 }, { xPercent: 600, duration: 0.8, ease: "power2.inOut" }, "-=0.1");
        if (hasFm) {
          tl.from(q(".f-fm"), { y: 30, opacity: 0, duration: 0.5 }, "+=0.6").add(countUp(q(".f-num"), { duration: 1.4 }), "<");
          if (hasBar) tl.from(q(".f-bar"), { scaleX: 0, duration: 1.4, ease: "power2.out" }, "<");
          tl.from(q(".f-note"), { y: 12, opacity: 0, duration: 0.4 }, "-=0.3");
        }
        // Idle: the trophy floats and a shine crosses the name every few seconds.
        tl.to(q(".f-icon"), { yPercent: -12, rotation: 6, duration: 1, ease: "sine.inOut", repeat: -1, yoyo: true });
        if (hasShine) tl.fromTo(q(".f-shine"), { xPercent: 0, opacity: 1 }, { xPercent: 600, duration: 0.9, ease: "power2.inOut", repeat: -1, repeatDelay: 3.5 }, "<");
      });
    },
    { scope: root, dependencies: [w, fm === null, fm?.won] },
  );

  const winner = w ? TEAM_STYLE[TEAM_SLOT[w]] : null;
  return (
    <div ref={root} className="relative flex h-full flex-col items-center justify-between gap-[2cqh] text-center">
      {w && <Celebration slot={TEAM_SLOT[w]} />}
      <div className="relative flex flex-col items-center gap-[1.4cqh]">
        <span className="flex items-center gap-[1.6cqh]">
          <span className="f-icon grid h-[7cqh] w-[7cqh] place-items-center rounded-full bg-accent text-on-accent" style={pieceEdge("var(--color-accent-edge)")} aria-hidden>
            <SiteIcon name="trophy" className="h-[4.4cqh] w-[4.4cqh]" />
          </span>
          <span className="f-label text-[3.2cqh] font-bold tracking-[0.2em] text-on-scene/75 uppercase">{w ? "Winners" : "Game over"}</span>
        </span>
        {w && winner ? (
          <span
            className={`f-name relative flex max-w-[80cqw] items-center gap-[2.4cqh] overflow-hidden rounded-[2.4cqh] px-[4cqh] py-[1.2cqh] font-display text-[8.4cqh] leading-tight font-bold break-words ${winner.fill}`}
            style={{ boxShadow: `0 1cqh 0 ${winner.edge}` }}
          >
            <TeamShape shape={winner.shape} className="h-[7cqh] w-[7cqh] shrink-0" label={`${winner.colour} ${winner.shape}`} />
            {view.teams[w].name}
            {/* Light sweep across the winner's name. */}
            <span className="f-shine pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-on-scene/40 opacity-0" aria-hidden />
          </span>
        ) : (
          <span className="f-name relative font-display text-[8.4cqh] leading-tight font-bold">It&apos;s a tie!</span>
        )}
      </div>
      <Podium entries={entries} className={`relative min-h-0 w-[60cqw] flex-1 ${fm ? "max-h-[38cqh]" : "max-h-[52cqh]"}`} />
      {fm && (
        <div className="f-fm relative flex flex-col items-center gap-[1cqh]">
          <p className="font-display text-[4.4cqh] leading-tight font-bold">
            Fast Money: <span className="f-num text-accent tabular">{fm.combined ?? 0}</span> of {fm.fmTarget}
          </p>
          <div className="h-[1.2cqh] w-[50cqw] overflow-hidden rounded-full bg-on-scene/15">{fm.won && <div className="f-bar h-full w-full origin-left bg-accent" />}</div>
          <p className="f-note text-[3.4cqh] font-semibold text-on-scene/85">
            {fm.won ? `Bonus won${view.prize ? `: ${view.prize}` : "!"}` : fmUnfinished ? "Fast Money ended early." : "So close. Great game!"}
          </p>
        </div>
      )}
    </div>
  );
}

// ---------- Cues ----------

function CueOverlay({ cue, view }: { cue: Cue | null; view: PublicView }) {
  if (!cue) return null;
  const banner = "rounded-[3cqh] px-[5cqh] py-[2.4cqh] font-display font-bold";
  let content: React.ReactNode = null;
  if (cue.kind === "strike") {
    const n = cue.count && cue.count > 0 ? Math.min(cue.count, 3) : 1;
    content = (
      <div className="flex gap-[3cqw]">
        {Array.from({ length: n }, (_, i) => (
          <motion.span
            key={i}
            className="grid h-[40cqh] w-[40cqh] place-items-center rounded-[5cqh] bg-strike-solid text-on-scene"
            style={{ boxShadow: "0 1.6cqh 0 var(--color-strike-edge), 0 0 10cqh color-mix(in srgb, var(--color-strike) 60%, transparent)" }}
            initial={{ scale: 1.8, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", visualDuration: 0.25, bounce: 0.45, delay: i * 0.08 }}
          >
            <StrikeMark className="h-[26cqh] w-[26cqh]" />
          </motion.span>
        ))}
      </div>
    );
  } else if (cue.kind === "buzz" && cue.team) {
    const style = TEAM_STYLE[TEAM_SLOT[cue.team]];
    content = (
      <span className={`flex items-center gap-[3cqh] text-[8cqh] ${banner} ${style.fill}`} style={{ boxShadow: `0 1.4cqh 0 ${style.edge}` }}>
        <TeamShape shape={style.shape} className="h-[9cqh] w-[9cqh]" />
        {view.teams[cue.team].name} buzzed first
      </span>
    );
  } else if (cue.kind === "duplicate") {
    content = (
      <span className={`bg-strike-solid text-[8cqh] text-on-scene ${banner}`} style={{ boxShadow: "0 1.4cqh 0 var(--color-strike-edge)" }}>
        Duplicate. Try again
      </span>
    );
  } else if (cue.kind === "timeout") {
    content = (
      <span className={`bg-strike-solid text-[12cqh] text-on-scene ${banner}`} style={{ boxShadow: "0 1.4cqh 0 var(--color-strike-edge)" }}>
        Time!
      </span>
    );
  }
  if (!content) return null;
  return (
    // Keyed by cue id so a repeat cue (a second strike) remounts and plays again.
    <motion.div
      key={cue.id}
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-scene-screen/40"
      aria-hidden
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration: 1.3, times: [0, 0.15, 0.85, 1], ease: "easeOut" }}
    >
      <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", visualDuration: 0.22, bounce: 0.35 }}>
        {content}
      </motion.div>
    </motion.div>
  );
}
