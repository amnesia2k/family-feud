"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import { Confetti, countUp, gsap, MOTION_OK, useGSAP } from "@/components/celebrate.tsx";
import { Board, Stage, StrikeBoxes, TEAM_FILL, TeamPanel, Tile, ValueBox, teamNumber } from "@/components/board.tsx";
import { secondsLeft } from "@/features/game/clock.ts";
import type { Cue, TeamId } from "@/shared/types.ts";
import type { PublicFmRow, PublicView } from "@/shared/views.ts";

export interface JoinInfo {
  joinUrl: string;
  qrSvg: string;
}

const other = (t: TeamId): TeamId => (t === "A" ? "B" : "A");

/**
 * Everything the projected board shows, from a public snapshot. Pure
 * presentation: the live page and the fixtures page both render this.
 *
 * Layout follows the reference board: a top bar (game title, round, strike
 * boxes), the content in the middle, and two full-width team score panels
 * along the bottom.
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
  return (
    <Stage className={className}>
      <div className="flex h-full flex-col">
        <TopBar view={view} />
        <div className="flex min-h-0 flex-1 flex-col px-[5cqw] py-[3.4cqh]">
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
        {!fmPlaying && view.stage !== "fmSetup" && (
          <footer className="grid h-[20cqh] shrink-0 grid-cols-2 border-t-[0.2cqh] border-on-stage/10">
            {(["A", "B"] as const).map((t) => (
              <TeamPanel key={t} team={t} name={teamLabel(view, t)} score={view.teams[t].score} active={highlight[t].active} tag={highlight[t].tag} />
            ))}
          </footer>
        )}
      </div>
      <CueOverlay cue={cue} view={view} />
    </Stage>
  );
}

function teamLabel(view: PublicView, t: TeamId) {
  return view.teams[t].named === false ? `Team ${teamNumber(t)}` : view.teams[t].name;
}

function TopBar({ view }: { view: PublicView }) {
  const r = view.round;
  const right =
    view.stage === "lobby"
      ? "Waiting for teams"
      : r
        ? `Round ${r.index + 1} / ${view.rounds}`
        : view.suddenDeath
          ? "Sudden Death"
          : view.fastMoney || view.stage === "fmSetup"
            ? "Fast Money"
            : view.stage === "final"
              ? "Final scores"
              : "";
  return (
    <header className="flex h-[10cqh] shrink-0 items-center justify-between gap-[3cqw] border-b-[0.2cqh] border-on-stage/10 bg-stage-deep/60 px-[2.6cqw]">
      <span className="line-clamp-1 font-display text-[3.4cqh] font-bold">{view.title}</span>
      <div className="flex shrink-0 items-center gap-[2.4cqw]">
        {r && r.multiplier > 1 && (
          <span className="rounded-full bg-accent px-[1.6cqh] py-[0.4cqh] text-[2.2cqh] font-bold text-on-accent">{r.multiplier === 2 ? "Double points" : `Triple points ×${r.multiplier}`}</span>
        )}
        <span className="text-[2.8cqh] font-semibold text-on-stage/85">{right}</span>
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
  else if (view.stage === "final") {
    const w = finalLeader(view);
    if (w) set(w, "Winner");
  }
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
  return (
    <div className="grid h-full grid-cols-[auto_1fr] items-center gap-[6cqw]">
      {/* Black-on-white QR with its own quiet zone. */}
      <div className="aspect-square h-[46cqh] rounded-[2cqh] bg-paper p-[2cqh] shadow-[0_0_6cqh_color-mix(in_srgb,var(--color-brand)_25%,transparent)] [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: join?.qrSvg ?? "" }} />
      <div className="flex min-w-0 flex-col gap-[2.4cqh]">
        <h1 className="font-display text-[9cqh] leading-none font-bold">Get Ready!</h1>
        <p className="text-[3cqh] text-on-stage/75">
          Scan the code with one phone per team, then name your team. No camera? Go to <span className="font-semibold text-on-stage">{host || "this site"}/join</span> and enter:
        </p>
        <div className="self-start rounded-[1.6cqh] bg-accent px-[3cqh] py-[1cqh] font-display text-[9cqh] leading-none font-bold tracking-[0.18em] text-on-accent">{view.code}</div>
        <p className="text-[2.4cqh] text-on-stage/70">
          {view.rules.multipliers.length} rounds ({view.rules.multipliers.map((m) => `${m}×`).join(", ")}) · first to {view.rules.target}
          {view.rules.canPlayOnAfterTarget ? " (the moderator may play on)" : ""}
        </p>
        {view.prize && (
          <p className="text-[2.6cqh] text-on-stage/75">
            Fast Money prize: <span className="font-semibold text-on-stage">{view.prize}</span>
          </p>
        )}
      </div>
    </div>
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
  const faceoffLive = (view.stage === "faceoff" || (view.stage === "suddenDeath" && !sd?.winner && !sd?.exhausted)) && buzzer;
  if (faceoffLive) {
    if (buzzer.open) status = "Buzzers open!";
    else if (buzzer.downLine && buzzer.answering) status = `Down the line: ${name(buzzer.answering)} answer next`;
    else if (buzzer.buzzed) status = buzzer.answering && buzzer.answering !== buzzer.buzzed ? `${name(buzzer.answering)} answer next` : `${name(buzzer.buzzed)} buzzed first`;
    else status = "Face-off. Get ready to buzz";
  } else if (sd?.exhausted && !sd.winner) status = "Next question coming up";
  else if (view.stage === "playOrPass" && r?.faceoffWinner) status = `${name(r.faceoffWinner)}: play or pass?`;
  else if (view.stage === "play" && r?.control) status = `${name(r.control)} playing the board`;
  else if (view.stage === "steal" && r?.control) {
    status = `${name(other(r.control))}: one guess to steal`;
    statusTone = "accent";
  } else if (view.stage === "roundResult" && r?.awardedTo) {
    status = `${r.steal?.success ? "Stolen! " : r.steal ? "Steal missed. " : ""}${name(r.awardedTo)} win ${r.awardedPoints} points`;
    if (view.winner === r.awardedTo) status += ` and reach ${view.target}!`;
    else if (view.winner) status += `. ${name(view.winner)} lead past ${view.target}!`;
    statusTone = "accent";
  } else if (sd?.winner) {
    status = `${name(sd.winner)} win Sudden Death!`;
    statusTone = "accent";
  }

  return (
    <div className="flex h-full flex-col gap-[3cqh]">
      <div className="flex flex-col items-center gap-[1.4cqh]">
        {sd && <span className="rounded-full bg-accent px-[2cqh] py-[0.6cqh] text-[2.4cqh] font-bold text-on-accent">Sudden Death · find the No. 1 answer</span>}
        {promptHidden ? (
          <h1 className="text-center font-display text-[6.4cqh] leading-tight font-bold text-on-stage/60 italic">Listen to the question…</h1>
        ) : (
          <h1 className="line-clamp-2 text-center font-display text-[6.4cqh] leading-tight font-bold break-words">{awaitingSd ? "Sudden Death continues…" : (r?.prompt ?? sd?.prompt)}</h1>
        )}
      </div>
      <div className="min-h-0 flex-1">
        {r && <Board tiles={r.tiles} />}
        {sd && !awaitingSd && (
          <div className="mx-auto h-[13cqh] w-[60%]">
            <Tile tile={sd.top ? { rank: 1, revealed: true, ...sd.top } : { rank: 1, revealed: false }} />
          </div>
        )}
      </div>
      <div className="flex min-h-[6cqh] items-center justify-center gap-[2cqw]">
        {view.clock && <AnswerClockBadge clock={view.clock} now={now} />}
        {status && (
          <p
            className={`rounded-full px-[3cqh] py-[1cqh] text-center font-display text-[3.2cqh] leading-tight font-bold ${statusTone === "accent" ? "bg-accent text-on-accent" : "bg-on-stage/10 text-on-stage"}`}
            aria-live="polite"
          >
            {status}
          </p>
        )}
        {r && r.pot > 0 && (
          <span className="rounded-full bg-on-stage/10 px-[2.4cqh] py-[1cqh] text-[2.6cqh] font-semibold text-on-stage/85">
            Pot <span className="font-display font-bold text-on-stage tabular">{r.pot}</span>
          </span>
        )}
      </div>
    </div>
  );
}

/** The moderator's answer clock: counts down, turns red near the end, then shows Time! until reset. */
function AnswerClockBadge({ clock, now }: { clock: NonNullable<PublicView["clock"]>; now: number }) {
  const running = clock.deadline !== null;
  if (!running && !clock.expired) return null;
  const left = running ? secondsLeft(clock.deadline, now) : 0;
  const out = !running || left === 0;
  const urgent = out || left <= 3;
  return (
    <div
      className={`flex h-[9cqh] min-w-[9cqh] items-center justify-center rounded-full border-[0.3cqh] px-[2.4cqh] font-display leading-none font-bold tabular ${
        urgent ? "border-strike bg-strike text-white shadow-[0_0_3cqh_color-mix(in_srgb,var(--color-strike)_55%,transparent)]" : "border-on-stage/25 bg-on-stage/10 text-on-stage"
      } ${out ? "text-[4.4cqh]" : "text-[6cqh]"}`}
      role="timer"
      aria-label={out ? "Time is up" : `${left} seconds left`}
    >
      {out ? "Time!" : left}
    </div>
  );
}

// ---------- Fast Money ----------

function FastMoneyIntro({ view }: { view: PublicView }) {
  const w = view.winner!;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-[4cqh] text-center">
      <span className={`rounded-full px-[3cqh] py-[1cqh] font-display text-[4.4cqh] font-bold ${TEAM_FILL[w]}`}>{view.teams[w].name}</span>
      <h1 className="font-display text-[13cqh] leading-none font-bold text-accent">Fast Money</h1>
      <p className="max-w-[70cqw] text-[3.4cqh] text-on-stage/80">
        Two players. Five questions. {view.rules.fastMoneyTarget} points or more wins{view.prize ? `: ${view.prize}` : "."}
      </p>
    </div>
  );
}

function FastMoney({ view, now }: { view: PublicView; now: number }) {
  const fm = view.fastMoney!;
  const player = fm.players[fm.turn];

  if (view.stage === "fmTurn") {
    const running = fm.status === "running";
    const left = running ? secondsLeft(fm.deadline, now) : fm.status === "ready" ? fm.seconds : 0;
    const urgent = running && left <= 5;
    return (
      <div className="flex h-full flex-col items-center justify-center gap-[3cqh] text-center">
        <p className="font-display text-[4.4cqh] font-bold">
          {player} <span className="font-semibold text-on-stage/70">· Player {fm.turn + 1}</span>
        </p>
        <div
          className={`flex h-[44cqh] min-w-[44cqh] items-center justify-center rounded-[3cqh] border-[0.3cqh] px-[4cqh] ${urgent ? "border-strike bg-strike text-white" : "border-on-stage/15 bg-on-stage/[0.07] text-on-stage"}`}
          role="timer"
          aria-label={`${left} seconds left`}
        >
          <span className="font-display text-[34cqh] leading-none font-bold tabular">{left}</span>
        </div>
        <p className="text-[3cqh] text-on-stage/80">
          {fm.status === "ready" ? `${fm.seconds} seconds. The clock starts after the first question.` : fm.status === "running" ? "seconds left" : "Time!"}
        </p>
      </div>
    );
  }

  // Scoring and reveal: five aligned rows and a prominent combined total.
  const rows = fm.rows[fm.turn];
  const p1Total = fm.totals[0];
  return (
    <div className="grid h-full min-h-0 grid-cols-[1fr_34cqh] gap-[4cqw]">
      <div className="flex min-h-0 flex-col gap-[1.6cqh]">
        <p className="font-display text-[3.6cqh] font-bold">
          {player}&apos;s answers {view.stage === "fmJudge" && <span className="font-semibold text-on-stage/70">· scoring…</span>}
        </p>
        <div className="grid min-h-0 flex-1 grid-rows-5 gap-[1.6cqh]">
          {rows.map((row, i) => (
            <FmRow key={i} row={row} question={fm.questions[i]} />
          ))}
        </div>
      </div>
      <div className="flex flex-col justify-center gap-[2.4cqh]">
        {fm.turn === 1 && p1Total !== null && <ValueBox label={fm.players[0]} value={p1Total} />}
        <div className={`flex flex-col items-center rounded-[2cqh] px-[2cqh] py-[2cqh] ${fm.won ? "bg-accent text-on-accent" : "border-[0.25cqh] border-on-stage/15 bg-on-stage/[0.08]"}`}>
          <span className="text-[2.2cqh] font-bold uppercase">Combined</span>
          <span className="font-display text-[12cqh] leading-none font-bold tabular">{fm.combined ?? "—"}</span>
          <span className="text-[2.4cqh] font-bold">of {fm.fmTarget}</span>
        </div>
        {fm.won && <p className="text-center font-display text-[4cqh] leading-tight font-bold text-accent">{fm.fmTarget} reached!</p>}
      </div>
    </div>
  );
}

/** One Fast Money row: the question on the left, the player's answer and points on the right. */
function FmRow({ row, question }: { row: PublicFmRow; question?: string }) {
  const answer =
    row.revealStep === 0 ? (
      <div className="min-h-0 rounded-[1.4cqh] border-[0.25cqh] border-on-stage/15 bg-on-stage/[0.07]" />
    ) : (
      <div className="flex min-h-0 items-center gap-[2cqh] rounded-[1.4cqh] border-[0.25cqh] border-brand-soft bg-brand px-[2.4cqh] text-on-brand shadow-[0_0_3cqh_color-mix(in_srgb,var(--color-brand)_40%,transparent)]">
        <span className="line-clamp-2 min-w-0 flex-1 font-display text-[3.4cqh] leading-tight font-bold uppercase break-words">{row.text}</span>
        {row.revealStep === 2 && <span className="rounded-[1cqh] bg-on-brand/20 px-[1.4cqh] py-[0.6cqh] font-display text-[3.8cqh] leading-none font-bold tabular">{row.points}</span>}
      </div>
    );
  if (!question) return answer;
  return (
    <div className="grid min-h-0 grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-stretch gap-[2cqh]">
      <p className="line-clamp-2 self-center text-[2.6cqh] leading-tight font-semibold text-on-stage/85 break-words">{question}</p>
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

  // The big reveal on the TV: trophy drop, name slam, then the Fast Money tally.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from(q(".f-icon"), { yPercent: -400, scale: 0.4, rotation: -30, opacity: 0, duration: 1, ease: "bounce.out" })
          .to(q(".f-icon"), { scale: 1.6, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.out" }, "-=0.15")
          .from(q(".f-label"), { letterSpacing: "1em", opacity: 0, duration: 0.6 }, "-=0.3")
          .from(q(".f-name"), { scale: 2.6, opacity: 0, duration: 0.55, ease: "expo.out" }, "-=0.2")
          // A little camera shake as the name lands.
          .to(root.current, { x: 10, duration: 0.05, repeat: 5, yoyo: true, ease: "none" }, "-=0.35")
          .set(root.current, { x: 0 })
          .fromTo(q(".f-shine"), { xPercent: 0, opacity: 1 }, { xPercent: 600, duration: 0.8, ease: "power2.inOut" }, "-=0.1")
          .from(q(".f-fm"), { y: 30, opacity: 0, duration: 0.5 }, "-=0.4")
          .add(countUp(q(".f-num"), { duration: 1.4 }), "<")
          .from(q(".f-bar"), { scaleX: 0, duration: 1.4, ease: "power2.out" }, "<")
          .from(q(".f-note"), { y: 12, opacity: 0, duration: 0.4 }, "-=0.3")
          // Idle: trophy float and a shine across the name every few seconds.
          .to(q(".f-icon"), { yPercent: -15, rotation: 5, duration: 1, ease: "sine.inOut", repeat: -1, yoyo: true })
          .fromTo(q(".f-shine"), { xPercent: 0, opacity: 1 }, { xPercent: 600, duration: 0.9, ease: "power2.inOut", repeat: -1, repeatDelay: 3.5 }, "<");
      });
    },
    { scope: root, dependencies: [w] },
  );

  return (
    <div ref={root} className="relative flex h-full flex-col items-center justify-center gap-[3cqh] text-center">
      {w && <Confetti count={60} size={1.4} />}
      <span className="f-icon relative inline-block text-[6cqh] leading-none" aria-hidden>
        🏆
      </span>
      <span className="f-label relative text-[2.8cqh] font-bold tracking-[0.2em] text-on-stage/70 uppercase">{w ? "Winners" : "Game over"}</span>
      {w ? (
        <span
          className={`f-name relative max-w-[80cqw] overflow-hidden rounded-[2cqh] px-[4cqh] py-[1.4cqh] font-display text-[9cqh] leading-tight font-bold break-words ${TEAM_FILL[w]}`}
        >
          {view.teams[w].name}
          {/* Light sweep across the winner's name. */}
          <span className="f-shine pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-on-stage/40 opacity-0" aria-hidden />
        </span>
      ) : (
        <span className="f-name relative font-display text-[8cqh] leading-tight font-bold">It&apos;s a tie!</span>
      )}
      {fm && (
        <div className="f-fm relative flex flex-col items-center gap-[1.2cqh]">
          <p className="font-display text-[4.4cqh] font-bold">
            Fast Money: <span className="f-num text-accent tabular">{fm.combined ?? 0}</span> of {fm.fmTarget}
          </p>
          <div className="h-[1cqh] w-[50cqw] overflow-hidden rounded-full bg-on-stage/15">{fm.won && <div className="f-bar h-full w-full origin-left bg-accent" />}</div>
          <p className="f-note text-[3cqh] font-semibold text-on-stage/85">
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
  let content: React.ReactNode = null;
  if (cue.kind === "strike") {
    const n = cue.count && cue.count > 0 ? Math.min(cue.count, 3) : 1;
    content = (
      <div className="flex gap-[3cqw]">
        {Array.from({ length: n }, (_, i) => (
          <motion.span
            key={i}
            className="flex h-[40cqh] w-[40cqh] items-center justify-center rounded-[4cqh] bg-strike font-display text-[34cqh] leading-none font-bold text-white shadow-[0_0_8cqh_color-mix(in_srgb,var(--color-strike)_60%,transparent)]"
            initial={{ scale: 1.8, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", visualDuration: 0.25, bounce: 0.45, delay: i * 0.08 }}
          >
            ✕
          </motion.span>
        ))}
      </div>
    );
  } else if (cue.kind === "buzz" && cue.team) {
    content = <span className={`rounded-[2.4cqh] px-[5cqh] py-[2.4cqh] font-display text-[8cqh] font-bold ${TEAM_FILL[cue.team]}`}>{view.teams[cue.team].name} buzzed first</span>;
  } else if (cue.kind === "duplicate") {
    content = <span className="rounded-[2.4cqh] bg-strike px-[5cqh] py-[2.4cqh] font-display text-[8cqh] font-bold text-white">Duplicate. Try again</span>;
  } else if (cue.kind === "timeout") {
    content = <span className="rounded-[2.4cqh] bg-strike px-[5cqh] py-[2.4cqh] font-display text-[10cqh] font-bold text-white">Time!</span>;
  }
  if (!content) return null;
  return (
    // Keyed by cue id so a repeat cue (a second strike) remounts and plays again.
    <motion.div
      key={cue.id}
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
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
