"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Confetti, countUp, gsap, MOTION_OK, SplitText, useGSAP } from "@/components/celebrate.tsx";
import { finalLeader } from "@/components/display-stage.tsx";
import { buttonClass } from "@/components/ui/button.tsx";
import { Buzzer, type BuzzerState } from "@/components/ui/buzzer.tsx";
import { ScoreCounter } from "@/components/ui/score-counter.tsx";
import { TeamBadge } from "@/components/ui/team-badge.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { AvatarPicker } from "@/components/ui/avatar-picker.tsx";
import { TeamAvatarGlyph } from "@/components/ui/team-avatar.tsx";
import { otherTeam, TEAM_SLOT, teamStyle } from "@/components/ui/team-slot.ts";
import { useConnectionToast } from "@/features/game/use-connection-toast.ts";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import { DURATION, EASE } from "@/lib/motion.ts";
import type { TeamId } from "@/games/survey-says/types.ts";
import type { PublicTile, TeamView } from "@/games/survey-says/views.ts";

type Look = { label: string; state: BuzzerState; status: string; disabled: boolean; pressed?: boolean };

/** How a headline feels: the team's own colour, a win, a miss, or just waiting. */
type Tone = "team" | "good" | "bad" | "calm";

/** The "what do I do now" line at the top of every phone state. */
type Moment = { title: string; body: string; tone: Tone };

/** Strikes before the other team may steal (the board shows three boxes). */
const MAX_STRIKES = 3;

/** Short, two-beat buzz for a good result ("Nailed it!"), after the 60 ms tap buzz on press. */
const GOOD_RESULT_VIBRATION = [40, 60, 40];

/** A team's display name; an unnamed slot reads as its number, like on the TV. */
function teamName(view: TeamView, t: TeamId) {
  return view.teams[t].named === false ? `Team ${TEAM_SLOT[t]}` : view.teams[t].name;
}

function liveBuzzer(view: TeamView) {
  return view.stage === "faceoff" ? view.round?.buzzer : view.stage === "suddenDeath" ? view.suddenDeath?.buzzer : null;
}

/** Works out the buzzer's explicit state. "You buzzed first" only appears once the server confirms it. */
export function buzzerLook(view: TeamView, team: TeamId, online: boolean, pending: boolean): Look {
  const buzzer = liveBuzzer(view);
  const idle = { disabled: true };

  if (!online) return { ...idle, state: "offline", label: "Offline", status: "Reconnecting to the game…" };
  if (pending) return { label: "Sent!", state: "pending", status: "Waiting for the server to confirm…", disabled: true, pressed: true };
  if (buzzer?.buzzed === team) return { ...idle, state: "won", label: "First!", status: "Answer out loud." };
  if (buzzer?.buzzed) return { ...idle, state: "lost", label: "Too late", status: `${teamName(view, buzzer.buzzed)} buzzed in first!` };
  if (buzzer?.open && view.canBuzz) return { label: "BUZZ!", state: "live", status: "Tap as soon as you know it!", disabled: false };
  if (view.stage === "faceoff" || (view.stage === "suddenDeath" && !view.suddenDeath?.winner)) {
    return { ...idle, state: "idle", label: "Get ready", status: "Send your player up. Buzzers open soon." };
  }
  return { ...idle, state: "idle", label: "Wait", status: stageHint(view, team) };
}

export function BuzzerScreen({
  view,
  team,
  online,
  pending,
  onBuzz,
  onSetAvatar,
}: {
  view: TeamView;
  team: TeamId;
  online: boolean;
  pending: boolean;
  onBuzz?: () => void;
  /** Lets the team change its avatar while the game is in the lobby. */
  onSetAvatar?: (avatar: string) => void;
}) {
  useConnectionToast(online, "Reconnecting to the game…");
  const moment = phoneMoment(view, team, online, pending);
  useGoodResultBuzz(moment.tone === "good" ? `${view.stageId}:${moment.title}` : null);
  if (view.stage === "final") return <ResultScreen view={view} team={team} />;

  const look = buzzerLook(view, team, online, pending);
  const style = teamStyle(team);
  const showBuzzer = view.stage === "faceoff" || (view.stage === "suddenDeath" && !view.suddenDeath?.winner);

  return (
    <main className="flex min-h-dvh w-full flex-col bg-canvas select-none">
      <div className={`flex min-h-dvh w-full flex-col ${style.tint}`}>
        <TeamBar view={view} team={team} />

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Headline moment={moment} />

          {/* The main action sits low on the screen, in the thumb zone. */}
          <div className="flex flex-1 flex-col justify-center gap-3">
            {showBuzzer ? <Buzzer slot={TEAM_SLOT[team]} state={look.state} label={look.label} onPress={onBuzz} /> : <StageBody view={view} team={team} onSetAvatar={onSetAvatar} />}
          </div>

          <ScoreStrip view={view} team={team} />
        </div>
      </div>
    </main>
  );
}

/** Two quick pulses when something good lands (won the buzz, won the round), once per moment. */
function useGoodResultBuzz(key: string | null) {
  useEffect(() => {
    if (key) navigator.vibrate?.(GOOD_RESULT_VIBRATION);
  }, [key]);
}

/** The team's own strip: its colour, shape and name, so a glance says whose phone this is. */
function TeamBar({ view, team }: { view: TeamView; team: TeamId }) {
  const style = teamStyle(team);
  const r = view.round;
  const where = r
    ? `Round ${r.index + 1} of ${view.rounds}${r.multiplier > 1 ? ` · ×${r.multiplier} points` : ""}`
    : view.suddenDeath
      ? "Sudden Death"
      : view.fastMoney || view.stage === "fmSetup"
        ? "Fast Money"
        : view.title;
  return (
    <header className={`sticky top-0 z-10 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 ${style.fill}`} style={{ boxShadow: `inset 0 calc(-1 * var(--piece-edge)) 0 ${style.edge}` }}>
      <div className="mx-auto flex max-w-md items-center gap-3">
        <TeamShape shape={style.shape} className="h-9 w-9 shrink-0" label={`${style.colour} ${style.shape}`} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-xl leading-tight font-bold">
            <TeamAvatarGlyph avatar={view.teams[team].avatar} className="mr-1.5" />
            {teamName(view, team)}
          </p>
          <p className="truncate text-sm font-semibold opacity-90">
            Room {view.code} · {where}
          </p>
        </div>
        <ModeToggle />
      </div>
    </header>
  );
}

/** The state's headline. It pops in when the moment changes and is announced to screen readers. */
function Headline({ moment }: { moment: Moment }) {
  const tone = {
    team: "text-ink",
    good: "text-success",
    bad: "text-strike",
    calm: "text-ink",
  }[moment.tone];
  return (
    <div role="status" aria-live="polite" className="text-center">
      <motion.div
        key={moment.title}
        initial={{ opacity: 0, scale: 0.85, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: DURATION.pop, ease: EASE.pop }}
      >
        <h1 className={`font-display text-[clamp(2rem,10vw,2.75rem)] leading-[1.05] font-bold text-balance ${tone}`}>{moment.title}</h1>
        <p className="mt-1 text-lg text-pretty text-muted">{moment.body}</p>
      </motion.div>
    </div>
  );
}

/** What fills the middle when the phone isn't a buzzer: the lobby, the board, or Fast Money. */
function StageBody({ view, team, onSetAvatar }: { view: TeamView; team: TeamId; onSetAvatar?: (avatar: string) => void }) {
  if (view.stage === "lobby") return <LobbyCard view={view} team={team} onSetAvatar={onSetAvatar} />;
  if (view.stage.startsWith("fm")) return <FastMoneyCard view={view} />;

  const r = view.round;
  const sd = view.suddenDeath;
  const tiles: PublicTile[] | null = r ? r.tiles : sd?.top ? [{ rank: 1, revealed: true, ...sd.top }] : null;
  const prompt = r?.prompt ?? sd?.prompt ?? "";
  if (!tiles) return null;
  return <BoardCard prompt={prompt} tiles={tiles} strikes={view.stage === "play" || view.stage === "steal" ? (r?.strikes ?? 0) : null} pot={r && view.stage !== "roundResult" ? r.pot : null} />;
}

function LobbyCard({ view, team, onSetAvatar }: { view: TeamView; team: TeamId; onSetAvatar?: (avatar: string) => void }) {
  const style = teamStyle(team);
  const avatar = view.teams[team].avatar ?? null;
  return (
    <section className="flex flex-col items-center gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper px-5 py-6 text-center" style={{ boxShadow: "0 var(--piece-edge) 0 var(--color-line)" }}>
      <span className={`grid h-24 w-24 place-items-center rounded-full ${style.fill}`} style={{ boxShadow: `0 6px 0 ${style.edge}` }}>
        {avatar ? <TeamAvatarGlyph avatar={avatar} className="lobby-bob text-5xl" /> : <TeamShape shape={style.shape} className="lobby-bob h-12 w-12" />}
      </span>
      <p className="text-muted">
        Questions show on the TV. When a face-off starts, this screen turns into your <strong className="text-ink">buzzer</strong>.
      </p>
      <p className="font-display text-lg font-bold">{view.title}</p>
      {onSetAvatar && (
        <div className="flex w-full flex-col gap-2 border-t-2 border-dashed border-line pt-4 text-left">
          <p className="label">{avatar ? "Change your avatar" : "Pick your avatar"}</p>
          <AvatarPicker value={avatar} onChange={onSetAvatar} slot={TEAM_SLOT[team]} taken={view.teams[otherTeam(team)].avatar ?? null} label="Team avatar" />
        </div>
      )}
    </section>
  );
}

/** The board as the TV shows it: revealed answers with points, the rest still hidden. */
function BoardCard({ prompt, tiles, strikes, pot }: { prompt: string; tiles: PublicTile[]; strikes: number | null; pot: number | null }) {
  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-4" style={{ boxShadow: "0 var(--piece-edge) 0 var(--color-line)" }} aria-label="The board">
      {prompt && <h2 className="text-center font-display text-xl leading-tight font-bold text-balance">{prompt}</h2>}
      <ol className="flex flex-col gap-1.5">
        {tiles.map((t) => (
          <li
            key={t.rank}
            className={`flex min-h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 ${t.revealed ? "bg-brand text-on-brand" : "bg-surface-tint text-muted"}`}
            style={{ boxShadow: `0 3px 0 ${t.revealed ? "var(--color-brand-edge)" : "var(--color-line)"}` }}
          >
            <span className="w-4 font-display font-bold tabular">{t.rank}</span>
            {t.revealed ? (
              <>
                <span className="min-w-0 flex-1 font-semibold break-words">{t.label}</span>
                <span className="shrink-0 font-display font-bold tabular">{t.points}</span>
              </>
            ) : (
              <span className="flex-1 text-sm font-semibold">
                <span aria-hidden="true">• • •</span>
                <span className="sr-only">Hidden</span>
              </span>
            )}
          </li>
        ))}
      </ol>
      {(strikes !== null || pot !== null) && (
        <div className="flex items-center justify-between gap-3">
          {strikes !== null ? (
            <span className="flex gap-1.5" role="img" aria-label={`${strikes} of ${MAX_STRIKES} strikes`}>
              {Array.from({ length: MAX_STRIKES }, (_, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`grid h-8 w-8 place-items-center rounded-[8px] border-2 font-display text-lg font-bold ${i < strikes ? "border-strike bg-strike-tint text-strike" : "border-line text-line"}`}
                >
                  ✕
                </span>
              ))}
            </span>
          ) : (
            <span />
          )}
          {pot !== null && (
            <span className="font-display font-bold text-muted">
              Pot <ScoreCounter value={pot} className="text-xl text-ink" />
            </span>
          )}
        </div>
      )}
    </section>
  );
}

/** Fast Money from the phone: who's playing and the points so far (only what the TV has revealed). */
function FastMoneyCard({ view }: { view: TeamView }) {
  const fm = view.fastMoney;
  if (!fm) {
    return (
      <section className="rounded-[var(--radius-sheet)] border-2 border-line bg-paper px-5 py-6 text-center" style={{ boxShadow: "0 var(--piece-edge) 0 var(--color-line)" }}>
        <p className="font-display text-xl font-bold">Five questions. Two players. One prize.</p>
        {view.prize && <p className="mt-1 text-muted">Playing for: {view.prize}</p>}
      </section>
    );
  }
  const style = teamStyle(fm.team);
  const combined = fm.combined;
  const progress = combined === null || fm.fmTarget <= 0 ? 0 : Math.min(1, combined / fm.fmTarget);
  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-4" style={{ boxShadow: "0 var(--piece-edge) 0 var(--color-line)" }} aria-label="Fast Money">
      <div className="flex justify-center">
        <TeamBadge slot={TEAM_SLOT[fm.team]} name={teamName(view, fm.team)} size="sm" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {fm.players.map((player, i) => {
          const total = fm.totals[i];
          const onNow = fm.turn === i && fm.status !== "done";
          return (
            <div key={i} className={`flex flex-col items-center rounded-[var(--radius-panel)] border-2 px-2 py-3 text-center ${onNow ? style.border : "border-line"}`}>
              <span className="text-xs font-bold tracking-wide text-muted uppercase">Player {i + 1}</span>
              <span className="w-full truncate font-semibold">{player || `Player ${i + 1}`}</span>
              <span className="font-display text-3xl leading-none font-bold tabular">{total === null ? "?" : <ScoreCounter value={total} />}</span>
            </div>
          );
        })}
      </div>
      <div>
        <div className="mb-1 flex justify-between text-sm font-semibold text-muted">
          <span>{combined === null ? "Total hidden for now" : `${combined} points`}</span>
          <span>Goal {fm.fmTarget}</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-surface-tint" role="progressbar" aria-label="Points toward the goal" aria-valuemin={0} aria-valuemax={fm.fmTarget} aria-valuenow={combined ?? 0}>
          <div className="h-full origin-left rounded-full bg-accent transition-transform duration-[var(--duration-count)] ease-[var(--ease-slide)]" style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>
      {view.prize && <p className="text-center text-sm text-muted">Playing for: {view.prize}</p>}
    </section>
  );
}

/** Both teams and their scores, along the bottom. Colour plus shape, never colour alone. */
function ScoreStrip({ view, team }: { view: TeamView; team: TeamId }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {(["A", "B"] as const).map((t) => {
        const style = teamStyle(t);
        const status = view.teams[t].claimed ? (view.teams[t].connected ? "Phone connected" : "Reconnecting…") : "Waiting to join";
        return (
          <section
            key={t}
            className={`flex min-w-0 flex-col rounded-[var(--radius-panel)] border-2 bg-paper px-3 py-2 ${t === team ? style.border : "border-line"}`}
            aria-label={`${teamName(view, t)}${t === team ? " (you)" : ""}: ${view.teams[t].score} points, ${status}`}
          >
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <TeamShape shape={style.shape} className={`h-4 w-4 shrink-0 ${style.text}`} />
              <span className="min-w-0 flex-1 truncate text-sm font-bold">{teamName(view, t)}</span>
              {t === team && <span className="rounded-full bg-surface-tint px-1.5 text-[11px] font-bold">You</span>}
            </div>
            <div className="flex items-end justify-between gap-1" aria-hidden="true">
              <span className="truncate text-[11px] font-semibold text-muted">{status}</span>
              <ScoreCounter value={view.teams[t].score} className="font-display text-2xl leading-none font-bold" />
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** The headline for each state: what just happened, and what to do now. */
function phoneMoment(view: TeamView, team: TeamId, online: boolean, pending: boolean): Moment {
  const them = otherTeam(team);
  const themName = teamName(view, them);
  const r = view.round;
  const sd = view.suddenDeath;
  const buzzer = liveBuzzer(view);
  const faceoffLive = view.stage === "faceoff" || (view.stage === "suddenDeath" && !sd?.winner);

  if (!online) return { title: "Reconnecting…", body: "Hang tight. Your buzzer comes back by itself.", tone: "calm" };

  if (faceoffLive) {
    if (pending) return { title: "Buzz sent…", body: "Checking who got there first.", tone: "team" };
    if (buzzer?.buzzed === team) return { title: "You're first!", body: "Answer out loud, now!", tone: "good" };
    if (buzzer?.buzzed) return { title: "Too late!", body: `${teamName(view, buzzer.buzzed)} buzzed in first. Listen for their answer.`, tone: "bad" };
    if (buzzer?.open && view.canBuzz) return { title: "Buzz in!", body: "Tap the moment you know the answer.", tone: "team" };
    if (sd?.exhausted) return { title: "Get ready", body: "The next Sudden Death question is coming up.", tone: "calm" };
    return { title: "Get ready", body: "Send your player up and listen to the host. Buzzers open soon.", tone: "calm" };
  }

  switch (view.stage) {
    case "lobby":
      return { title: "You're in!", body: "Waiting for the host to start the game.", tone: "team" };
    case "playOrPass":
      return r?.faceoffWinner === team
        ? { title: "You won the face-off!", body: "Tell the host: play or pass?", tone: "good" }
        : { title: `${themName} won the face-off`, body: "They're choosing to play or pass.", tone: "calm" };
    case "play":
      return r?.control === team
        ? { title: "Your board!", body: "Keep naming answers. Three strikes and the other team can steal.", tone: "team" }
        : { title: "Huddle up", body: `${themName} is playing. Plan a steal answer in case they strike out.`, tone: "calm" };
    case "steal":
      return r?.control === team
        ? { title: "Fingers crossed", body: `${themName} gets one guess to steal your points.`, tone: "calm" }
        : { title: "Steal it!", body: "One guess for all the points. Agree on an answer and tell the host.", tone: "team" };
    case "roundResult":
      if (r?.awardedTo === team) return { title: "Nailed it!", body: `+${r.awardedPoints} points for your team.`, tone: "good" };
      if (r?.awardedTo) return { title: "So close", body: `${themName} took ${r.awardedPoints} points this round.`, tone: "bad" };
      return { title: "Round over", body: "Watch the TV for the next round.", tone: "calm" };
    case "suddenDeath":
      return sd?.winner === team
        ? { title: "You won Sudden Death!", body: `+${sd.awardedPoints} points. What a finish!`, tone: "good" }
        : { title: "Sudden Death is over", body: `${themName} got there first.`, tone: "bad" };
    case "fmSetup":
    case "fmTurn":
    case "fmJudge":
    case "fmReveal":
      return fastMoneyMoment(view, team);
    default:
      return { title: "Watch the TV", body: "Your phone wakes up when it's needed.", tone: "calm" };
  }
}

function fastMoneyMoment(view: TeamView, team: TeamId): Moment {
  const fm = view.fastMoney;
  const playing = fm?.team ?? view.winner;
  const mine = playing === team;
  const playingName = playing ? teamName(view, playing) : "The winners";
  const player = fm ? fm.players[fm.turn] || `Player ${fm.turn + 1}` : "";

  if (view.stage === "fmSetup" || !fm) {
    return mine
      ? { title: "Fast Money!", body: "Pick two players. Player 1 goes first while player 2 steps out of earshot.", tone: "good" }
      : { title: "Fast Money", body: `${playingName} is playing for the prize. Cheer them on!`, tone: "calm" };
  }
  if (view.stage === "fmTurn") {
    if (fm.status === "running") return { title: `${player} is on the clock!`, body: mine ? "Quick answers, no repeats." : `Cheer on ${playingName}.`, tone: mine ? "team" : "calm" };
    return { title: `${player}, get ready`, body: "Five questions, as fast as you can, once the host starts the clock.", tone: mine ? "team" : "calm" };
  }
  if (view.stage === "fmJudge") return { title: "Checking the answers", body: `The host is scoring ${player}'s answers.`, tone: "calm" };
  if (fm.won === true) return mine ? { title: "You did it!", body: `${fm.fmTarget} points reached. The prize is yours!`, tone: "good" } : { title: `${playingName} won Fast Money!`, body: "Give them a cheer.", tone: "calm" };
  if (fm.won === false) return { title: "So close", body: `Not quite ${fm.fmTarget} points this time.`, tone: mine ? "bad" : "calm" };
  return { title: "Survey says…", body: "Watch the TV as the answers are revealed.", tone: "calm" };
}

/** Big win / lose / tie screen when the moderator ends the game. Choreographed with GSAP. */
function ResultScreen({ view, team }: { view: TeamView; team: TeamId }) {
  const leader = finalLeader(view);
  const them = otherTeam(team);
  const mine = { name: teamName(view, team), score: view.teams[team].score, team };
  const theirs = { name: teamName(view, them), score: view.teams[them].score, team: them };
  const outcome = leader === null ? "tie" : leader === team ? "win" : "lose";
  const style = teamStyle(team);
  const root = useRef<HTMLElement>(null);
  const wonFastMoney = !!view.fastMoney?.won;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);
        const title = SplitText.create(q(".r-title"), { type: "words,chars" });
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        if (outcome === "win") {
          tl.from(root.current, { filter: "brightness(1.8)", duration: 0.6, ease: "power2.out" })
            .from(q(".r-icon"), { y: -220, scale: 0.3, rotation: -40, opacity: 0, duration: 0.9, ease: "bounce.out" }, 0.1)
            .from(q(".r-pill"), { scale: 0, opacity: 0, duration: 0.45, ease: "back.out(3)" }, "-=0.3")
            .from(title.chars, { y: 70, rotationX: -90, opacity: 0, transformOrigin: "50% 100%", stagger: 0.035, duration: 0.6, ease: "back.out(2.2)" }, "-=0.2")
            .from(q(".r-sub"), { y: 16, opacity: 0, duration: 0.4 }, "-=0.25")
            .from(q(".r-box"), { y: 40, scale: 0.85, opacity: 0, stagger: 0.12, duration: 0.5, ease: "back.out(1.8)" }, "-=0.1")
            .add(countUp(q(".r-num")), "<");
          // The Fast Money line shows only when it was won, and GSAP warns about an empty target.
          if (wonFastMoney) tl.from(q(".r-extra"), { scale: 0.6, opacity: 0, duration: 0.5, ease: "elastic.out(1, 0.5)" }, "-=0.5");
          tl.from(q(".r-cta"), { y: 24, opacity: 0, duration: 0.4 }, "-=0.2")
            // Idle: the trophy keeps bobbing and the headline glints every few seconds.
            .to(q(".r-icon"), { y: -12, rotation: 4, duration: 0.8, ease: "sine.inOut", repeat: -1, yoyo: true }, ">")
            .to(title.chars, { color: themeColor("--color-accent"), stagger: { each: 0.04, yoyo: true, repeat: 1 }, duration: 0.18, repeat: -1, repeatDelay: 2.4 }, "<");
        } else if (outcome === "lose") {
          tl.from(root.current, { opacity: 0, duration: 0.6, ease: "power1.out" })
            .from(q(".r-icon"), { y: -60, opacity: 0, duration: 0.9, ease: "power2.out" }, 0.2)
            .from(q(".r-pill"), { opacity: 0, y: 8, duration: 0.5 }, "-=0.4")
            // The headline drops in heavy, then squashes a touch.
            .from(title.words, { y: -30, opacity: 0, stagger: 0.15, duration: 0.7, ease: "power4.in" }, "-=0.2")
            .to(q(".r-title"), { scaleY: 0.9, duration: 0.12, ease: "power1.out", yoyo: true, repeat: 1, transformOrigin: "50% 100%" })
            .from(q(".r-sub"), { opacity: 0, duration: 0.6 }, "-=0.1")
            .from(q(".r-box"), { y: 20, opacity: 0, stagger: 0.15, duration: 0.6 }, "-=0.3")
            .add(countUp(q(".r-num"), { duration: 1.6 }), "<")
            .from(q(".r-cta"), { y: 12, opacity: 0, duration: 0.5 }, "-=0.6")
            // Idle: a slow, glum sway.
            .fromTo(q(".r-icon"), { rotation: -3 }, { rotation: 3, y: 4, duration: 1.5, ease: "sine.inOut", repeat: -1, yoyo: true }, ">");
        } else {
          tl.from(q(".r-icon"), { scale: 0, rotation: -30, duration: 0.6, ease: "back.out(2.5)" })
            .to(q(".r-icon"), { rotation: 12, duration: 0.09, repeat: 5, yoyo: true, ease: "sine.inOut" })
            .from(title.chars, { scale: 0, opacity: 0, stagger: { each: 0.03, from: "center" }, duration: 0.45, ease: "back.out(2.5)" }, "-=0.2")
            .from(q(".r-sub"), { y: 12, opacity: 0, duration: 0.4 }, "-=0.2")
            .from(q(".r-box"), { y: 30, opacity: 0, stagger: 0.1, duration: 0.5, ease: "back.out(1.6)" }, "-=0.1")
            .add(countUp(q(".r-num")), "<")
            .from(q(".r-cta"), { y: 16, opacity: 0, duration: 0.4 }, "-=0.4");
        }
      });
    },
    { scope: root, dependencies: [outcome, wonFastMoney] },
  );

  const endedEarly = view.endedEarly ? <span className="block text-base opacity-80">The host ended the game early.</span> : null;

  if (outcome === "win") {
    return (
      <main ref={root} className={`relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-10 text-center ${style.fill}`}>
        <ModeToggle className="mode-toggle-floating" />
        <div className="phone-dots absolute inset-0" aria-hidden="true" />
        <Confetti colors={["var(--color-accent)", "var(--color-paper)", "var(--color-accent-soft)", style.edge]} />
        <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-4 [perspective:600px]">
          <span className="r-icon inline-block text-7xl" aria-hidden>
            🏆
          </span>
          <p className="r-pill phone-glass flex items-center gap-2 rounded-full px-4 py-1 text-sm font-bold tracking-[0.2em] uppercase">
            <TeamShape shape={style.shape} className="h-4 w-4" /> Champions
          </p>
          <h1 className="r-title font-display text-5xl leading-none font-bold">You won the game!</h1>
          <p className="r-sub text-lg opacity-90">
            Congratulations, <span className="font-bold">{mine.name}</span>!{endedEarly}
          </p>
          <FinalScore mine={mine} theirs={theirs} onTeam />
          {view.fastMoney?.won && <p className="r-extra phone-glass rounded-full px-4 py-1 font-semibold">And you won Fast Money{view.prize ? `: ${view.prize}` : "!"}</p>}
          <Link href="/join" className={`r-cta ${buttonClass("accent", "lg", "mt-2 w-full")}`}>
            Play another game
          </Link>
        </div>
      </main>
    );
  }

  if (outcome === "lose") {
    return (
      <main ref={root} className="result-lose flex min-h-dvh flex-col items-center justify-center px-6 py-10 text-center">
        <ModeToggle className="mode-toggle-floating" />
        <div className="flex w-full max-w-sm flex-col items-center gap-4">
          <span className="r-icon inline-block text-7xl grayscale-[0.2]" aria-hidden>
            😔
          </span>
          <p className="r-pill rounded-full bg-surface-tint px-4 py-1 text-sm font-bold tracking-[0.2em] text-muted uppercase">Game over</p>
          <h1 className="r-title font-display text-5xl leading-none font-bold text-ink">So close!</h1>
          <p className="r-sub text-lg text-muted">
            <span className="font-bold text-ink">{theirs.name}</span> won this time. Better luck next game, {mine.name}.{endedEarly}
          </p>
          <FinalScore mine={mine} theirs={theirs} />
          <Link href="/join" className={`r-cta ${buttonClass("secondary", "lg", "mt-2 w-full")}`}>
            Play another game
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main ref={root} className="felt-table flex min-h-dvh flex-col items-center justify-center px-6 py-10 text-center">
      <ModeToggle className="mode-toggle-floating" />
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <span className="r-icon inline-block text-7xl" aria-hidden>
          🤝
        </span>
        <h1 className="r-title font-display text-5xl leading-none font-bold text-brand">It&apos;s a tie!</h1>
        <p className="r-sub text-lg text-muted">
          Nobody could pull ahead. What a game!{endedEarly}
        </p>
        <FinalScore mine={mine} theirs={theirs} />
        <Link href="/join" className={`r-cta ${buttonClass("primary", "lg", "mt-2 w-full")}`}>
          Play another game
        </Link>
      </div>
    </main>
  );
}

type FinalTeam = { name: string; score: number; team: TeamId };

function FinalScore({ mine, theirs, onTeam = false }: { mine: FinalTeam; theirs: FinalTeam; onTeam?: boolean }) {
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      {[
        { t: mine, label: "You" },
        { t: theirs, label: "Them" },
      ].map(({ t, label }) => {
        const style = teamStyle(t.team);
        return (
          <div key={label} className={`r-box rounded-[var(--radius-panel)] px-3 py-3 ${onTeam ? "phone-glass" : "border-2 border-line bg-paper text-ink"}`}>
            <div className={`flex items-center justify-center gap-1 text-xs font-bold tracking-wide uppercase ${onTeam ? "opacity-80" : "text-muted"}`}>
              <TeamShape shape={style.shape} className={`h-3.5 w-3.5 ${onTeam ? "" : style.text}`} label={`${style.colour} ${style.shape}`} />
              {label}
            </div>
            <div className="truncate font-semibold">{t.name}</div>
            <div className="r-num font-display text-4xl leading-none font-bold tabular">{t.score}</div>
          </div>
        );
      })}
    </div>
  );
}

function stageHint(view: TeamView, team: TeamId): string {
  const r = view.round;
  switch (view.stage) {
    case "lobby":
      return "You're in! Waiting for the host to start.";
    case "playOrPass":
      return r?.faceoffWinner === team ? "You won the face-off. Play or pass?" : "The other team is choosing play or pass.";
    case "play":
      return r?.control === team ? "Your board. Keep naming answers!" : "Huddle up for a possible steal.";
    case "steal":
      return r?.control === team ? "The other team gets one guess to steal." : "One guess to steal. Agree on an answer.";
    case "roundResult":
      return r?.awardedTo === team ? `You won ${r.awardedPoints} points!` : "Round over.";
    case "suddenDeath":
      return view.suddenDeath?.winner === team ? "You won Sudden Death!" : "Sudden Death is over.";
    case "fmSetup":
    case "fmTurn":
    case "fmJudge":
    case "fmReveal":
      return view.winner === team ? "Fast Money! Watch the board." : "Fast Money in progress.";
    default:
      return "Waiting…";
  }
}

/** A theme colour's current value; GSAP tweens real colours, not CSS variables. */
function themeColor(token: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || "#ffc23d";
}
