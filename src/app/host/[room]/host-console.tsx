"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import Link from "next/link";
import { motion } from "motion/react";
import { use, useEffect, useState, useSyncExternalStore } from "react";
import { TEAM_FILL, TEAM_SWATCH, TEAM_TEXT, TEAM_TINT, teamNumber } from "@/components/board.tsx";
import { useConfirm } from "@/components/confirm-dialog.tsx";
import { finalLeader } from "@/components/display-stage.tsx";
import { RulesEditor } from "@/components/rules-editor.tsx";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { secondsLeft, useServerClock } from "@/features/game/clock.ts";
import { useConnectionToast } from "@/features/game/use-connection-toast.ts";
import { useHostRoom } from "@/features/game/use-host-room.ts";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import { gameRules, roundCount } from "@/shared/engine.ts";
import { matchAnswer } from "@/shared/pack.ts";
import type { Ack, HostCommand } from "@/shared/protocol.ts";
import { RULES } from "@/shared/rules.ts";
import { faceoffAnswering } from "@/shared/types.ts";
import type { FaceoffState, GameState, Question, TeamId } from "@/shared/types.ts";
import type { HostView } from "@/shared/views.ts";

type Run = (cmd: HostCommand) => Promise<boolean>;
type Release = (t: TeamId) => Promise<{ ok: boolean; error?: string }>;
const noopSubscribe = () => () => {};

export default function HostConsole({ params }: { params: Promise<{ room: string }> }) {
  const { room } = use(params);
  const { result, online, send, release, serverNow } = useHostRoom(room);
  useConnectionToast(online, "Reconnecting. Controls are paused.");
  const [busy, setBusy] = useState(false);

  if (!result) return <LoadingScreen label="Connecting to your room" />;
  if (result.status !== "ok") return <NoAccess status={result.status} room={room} />;

  const view = result.view;
  const s = view.state;
  const run: Run = async (cmd) => {
    setBusy(true);
    const ack = await send(cmd, s.stageId);
    setBusy(false);
    if (!ack.ok) showRejection(ack);
    return ack.ok;
  };

  return (
    <main className="game-bg min-h-dvh">
      <ConsoleHeader view={view} online={online} run={run} />
      <div className="mx-auto grid w-full max-w-[1280px] items-start gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <fieldset disabled={busy || !online} className="contents">
          <div className="flex min-w-0 flex-col gap-4">
            <UndoBar s={s} run={run} />
            <StagePanel s={s} run={run} serverNow={serverNow} />
          </div>
          <aside className="flex min-w-0 flex-col gap-4">
            <BuzzCard s={s} run={run} />
            <ClockCard s={s} run={run} serverNow={serverNow} />
            <TeamsCard view={view} release={release} />
            <InviteCard s={s} />
            <Tools s={s} run={run} />
          </aside>
        </fieldset>
      </div>
      {s.stage === "final" && <GameOverDialog s={s} />}
    </main>
  );
}

/** Why this console can't open: signed out, a wrong link, or someone else's game. */
function NoAccess({ status, room }: { status: "signedOut" | "notFound" | "forbidden"; room: string }) {
  const copy = {
    signedOut: { title: "Sign in to host", body: "Sign in with the account that created this game to open its controls." },
    notFound: { title: "Room not found", body: "This game doesn't exist. Check the link, or start a new game." },
    forbidden: { title: "Not your game", body: "This game belongs to another host account. Sign in with that account to run it." },
  }[status];
  return (
    <main className="auth-page">
      <ModeToggle className="mode-toggle-floating" />
      <div className="auth-card team-card">
        <h1 className="font-display text-3xl">{copy.title}</h1>
        <p className="text-muted">{copy.body}</p>
        {status === "signedOut" ? (
          <Link href={`/sign-in?redirect_url=${encodeURIComponent(`/host/${room}`)}`} className="btn-primary">
            Sign in
          </Link>
        ) : (
          <Link href="/host" className="btn-primary">
            Moderator home
          </Link>
        )}
      </div>
    </main>
  );
}

// ---------- header ----------

function phaseLabel(s: GameState): string {
  const r = s.round;
  switch (s.stage) {
    case "lobby":
      return "Waiting for game to start";
    case "faceoff":
      return "Face-off round";
    case "playOrPass":
      return "Play or pass";
    case "play":
      return `${teamName(s, r?.control)} playing`;
    case "steal":
      return `${teamName(s, r?.control === "A" ? "B" : "A")} stealing`;
    case "roundResult":
      return `Round ${r!.index + 1} complete`;
    case "suddenDeath":
      return "Sudden Death";
    case "fmSetup":
      return "Fast Money · setup";
    case "fmTurn":
      return `Fast Money · player ${s.fastMoney!.turn + 1}`;
    case "fmJudge":
      return `Fast Money · scoring`;
    case "fmReveal":
      return `Fast Money · reveal`;
    case "final":
      return "Game over";
  }
}

function ConsoleHeader({ view, online, run }: { view: HostView; online: boolean; run: Run }) {
  const s = view.state;
  const r = s.round;
  const round = r ? `Round ${r.index + 1}/${s.pack.main.length}` : s.stage === "lobby" ? "Lobby" : s.suddenDeath ? "Sudden Death" : s.fastMoney ? "Fast Money" : "";
  const tone = s.stage === "lobby" ? "phase-pill-accent" : s.stage === "final" ? "phase-pill-done" : "";
  const icon = s.stage === "final" ? "trophy" : s.stage === "lobby" ? "users" : s.stage === "faceoff" || s.stage === "suddenDeath" ? "bolt" : "users";
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-3 py-2.5 sm:px-4">
        <div className="min-w-0">
          <div className="truncate font-display text-xl leading-tight font-bold">{s.pack.name}</div>
          <div className="text-xs text-muted">
            Room <span className="font-semibold text-ink">{s.code}</span>
            {round && <> · {round}</>} ·{" "}
            <span className={`font-semibold ${online ? "text-success" : "text-strike"}`}>{online ? "● Live" : "↻ Offline"}</span>
          </div>
        </div>
        <div className="order-3 flex w-full items-center justify-center gap-5 sm:order-none sm:w-auto">
          {(["A", "B"] as const).map((t, i) => (
            <div key={t} className="flex items-center gap-5">
              {i === 1 && <span className="text-sm font-semibold text-muted">vs</span>}
              <div className="min-w-0 text-center">
                <div className={`max-w-[9rem] truncate text-[11px] font-bold uppercase ${TEAM_TEXT[t]}`}>{teamName(s, t)}</div>
                <div className={`font-display text-3xl leading-none font-bold tabular ${TEAM_TEXT[t]}`}>{s.teams[t].score}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <a href="#invite" className="inline-flex min-h-10 items-center gap-2 rounded-[10px] bg-brand px-3 font-display font-semibold text-on-brand hover:bg-brand-edge">
            <SiteIcon name="qr" className="h-5 w-5" /> <span className="hidden sm:inline">Invite</span>
            <span className="rounded-full bg-accent px-2 py-0.5 font-mono text-[11px] font-bold text-on-accent">{s.code}</span>
          </a>
          <a href={`/display/${s.roomId}`} target="_blank" rel="noopener" className="pill !min-h-10">
            <SiteIcon name="tv" /> TV
          </a>
          <ModeToggle />
          <HeaderMenu s={s} run={run} />
        </div>
      </div>
      <div className="flex justify-center pb-3">
        <span className={`phase-pill ${tone}`}>
          <SiteIcon name={icon} /> {phaseLabel(s)}
        </span>
      </div>
    </header>
  );
}

function HeaderMenu({ s, run }: { s: GameState; run: Run }) {
  const [confirm, confirmDialog] = useConfirm();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      {confirmDialog}
      <button type="button" className="pill !min-h-10 !px-2.5" aria-label="More options" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <SiteIcon name="more" />
      </button>
      {open && (
        <>
          <button type="button" className="fixed inset-0 z-30 cursor-default" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div role="menu" className="absolute right-0 z-40 mt-2 flex w-60 flex-col rounded-[12px] border border-line bg-paper p-1.5 shadow-[0_12px_32px_#0f172a1f]">
            <a role="menuitem" href={`/display/${s.roomId}`} target="_blank" rel="noopener" className="menu-item" onClick={() => setOpen(false)}>
              <SiteIcon name="tv" /> Open TV board
            </a>
            <a role="menuitem" href="#tools" className="menu-item" onClick={() => setOpen(false)}>
              <SiteIcon name="edit" /> Moderator tools
            </a>
            <Link role="menuitem" href="/host" className="menu-item">
              <SiteIcon name="home" /> Your games
            </Link>
            {s.stage !== "final" && (
              <button
                role="menuitem"
                type="button"
                className="menu-item !text-strike"
                onClick={async () => {
                  setOpen(false);
                  const ok = await confirm({
                    title: "End the game now?",
                    body: "The current scores become final on the board and both phones. Play can't resume.",
                    confirmLabel: "End game",
                    cancelLabel: "Keep playing",
                  });
                  if (ok) void run({ type: "endGame" });
                }}
              >
                <SiteIcon name="close" /> End game
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** The instruction + main action card at the top of the left column. */
/** Takes back the last ruling in this round. Gone once the pot is awarded. */
function UndoBar({ s, run }: { s: GameState; run: Run }) {
  const last = s.undo?.at(-1);
  if (!last || !["faceoff", "playOrPass", "play", "steal"].includes(s.stage)) return null;
  return (
    <section className="console-card flex flex-wrap items-center justify-between gap-2 !py-2 text-sm">
      <span className="text-muted">
        Disputed ruling? Last: <strong className="text-ink">{last.label}</strong>
      </span>
      <button type="button" className="pill" onClick={() => run({ type: "undo" })}>
        ↶ Undo
      </button>
    </section>
  );
}

function ActionBar({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <section className="console-card order-[-1] flex flex-col gap-3">
      {hint && <div className="text-sm text-muted">{hint}</div>}
      <div className="flex flex-wrap gap-2 [&>*]:min-w-[8rem] [&>*]:flex-1">{children}</div>
    </section>
  );
}


// ---------- shared pieces ----------

/** The question with its answers inside, like the reference board card. */
function QuestionCard({ label, text, badge, children }: { label?: string; text: string; badge?: { text: string; tone: "accent" | "blue" }; children?: React.ReactNode }) {
  return (
    <section className="console-card flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {label && <div className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</div>}
          <h2 className="font-display text-[26px] leading-tight font-bold">{text}</h2>
        </div>
        {badge && <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${badge.tone === "accent" ? "bg-accent text-on-accent" : "bg-brand text-on-brand"}`}>{badge.text}</span>}
      </div>
      {children}
    </section>
  );
}

/** Ranked private answer list. Each row shows the answer, points, and an action strip. */
function AnswerKey({ q, revealed, onPick, verb }: { q: Question; revealed: string[]; onPick?: (id: string) => void; verb?: string }) {
  return (
    <ol className="flex flex-col gap-2.5" aria-label="Answer key">
      {q.answers.map((a, i) => {
        const shown = revealed.includes(a.id);
        const actionable = !!onPick && !shown;
        return (
          <li key={a.id} className={`overflow-hidden rounded-[12px] border-2 ${shown ? "border-brand bg-brand-wash" : "border-line bg-paper"}`}>
            <div className="flex items-center gap-3 px-4 py-3">
              <span className={`font-display text-xl font-bold ${shown ? "text-brand" : "text-muted"}`}>#{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-medium break-words">{a.label}</span>
                {a.aliases.length > 0 && <span className="block text-sm text-muted">also: {a.aliases.join(", ")}</span>}
              </span>
              <span className="shrink-0 rounded-full border border-line bg-paper px-2.5 py-0.5 text-xs font-bold tabular">{a.points} pts</span>
            </div>
            {actionable ? (
              <button type="button" onClick={() => onPick?.(a.id)} className="w-full border-t border-line py-2.5 font-display font-semibold text-brand transition-colors hover:bg-surface-tint">
                {verb}
              </button>
            ) : (
              <div className={`border-t py-2 text-center text-sm font-semibold ${shown ? "border-brand/30 text-brand" : "border-line text-muted"}`}>{shown ? "On the board" : "Hidden"}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function promptBadge(shown: boolean): { text: string; tone: "accent" | "blue" } {
  return shown ? { text: "On the TV", tone: "blue" } : { text: "Hidden on TV", tone: "accent" };
}

/** Shows or hides the face-off question on the TV. Phones never show it during a face-off. */
function PromptToggle({ shown, run }: { shown: boolean; run: Run }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-canvas px-3 py-2 text-sm">
      <span className="text-muted">{shown ? "Players can read the question on the TV." : "Hidden on the TV until you have read it aloud."}</span>
      <button type="button" className="pill" onClick={() => run({ type: "showQuestion", visible: !shown })}>
        <SiteIcon name="tv" /> {shown ? "Hide from TV" : "Show on TV"}
      </button>
    </div>
  );
}

/** Answer clock on the TV board. The moderator picks a length, starts it, and resets it. */
function ClockCard({ s, run, serverNow }: { s: GameState; run: Run; serverNow: () => number }) {
  const clock = s.clock ?? { seconds: gameRules(s).answerClockSeconds, deadline: null, expired: false };
  const [seconds, setSeconds] = useState<number>(clock.seconds);
  const running = clock.deadline !== null;
  const now = useServerClock(running, serverNow, 200);
  const live = ["faceoff", "playOrPass", "play", "steal"].includes(s.stage) || (s.stage === "suddenDeath" && !s.suddenDeath?.winner && !s.suddenDeath?.exhausted);
  if (!live) return null;
  const left = running ? secondsLeft(clock.deadline, now) : seconds;
  const red = clock.expired || (running && left <= 3);
  return (
    <section className="console-card flex flex-col gap-3">
      <h3 className="flex items-center justify-between gap-2 font-display text-lg font-bold">
        <span>⏱ Answer clock</span>
        <span className={`font-display text-3xl tabular ${red ? "text-strike" : "text-ink"}`} role="timer">
          {clock.expired ? "Time!" : `${left}s`}
        </span>
      </h3>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Clock length">
        {RULES.answerClockChoices.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={seconds === n}
            className={`pill !min-h-9 flex-1 justify-center ${seconds === n ? "!border-brand !bg-brand !text-on-brand" : ""}`}
            onClick={() => setSeconds(n)}
          >
            {n}s
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-primary" onClick={() => run({ type: "clockStart", seconds })}>
          {running ? "Restart" : "Start"}
        </button>
        <button type="button" className="btn-secondary" disabled={!running && !clock.expired} onClick={() => run({ type: "clockReset" })}>
          Reset
        </button>
      </div>
      <p className="text-xs text-muted">Counts down on the TV. It stops when you judge an answer or the game moves on. It never calls a strike for you.</p>
    </section>
  );
}

function teamName(s: GameState, t: TeamId | null | undefined) {
  return t ? s.teams[t].name : "";
}

function TeamChip({ s, team }: { s: GameState; team: TeamId }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 font-bold ${TEAM_FILL[team]}`}>{teamName(s, team)}</span>;
}

// ---------- right column ----------

/** Buzz queue: who buzzed first, plus the manual buzz fallback. */
function BuzzCard({ s, run }: { s: GameState; run: Run }) {
  const fo: FaceoffState | null = s.stage === "faceoff" ? (s.round?.faceoff ?? null) : s.stage === "suddenDeath" && !s.suddenDeath?.winner && !s.suddenDeath?.exhausted ? s.suddenDeath!.faceoff : null;
  const answering = fo ? faceoffAnswering(fo) : null;
  if (fo?.buzzed) {
    return (
      <section className="console-card !border-brand !bg-brand-wash flex flex-col gap-3">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold">
          <SiteIcon name="bolt" className="h-5 w-5 text-brand" /> First buzzer
        </h3>
        <div className="rounded-[12px] border-2 border-brand bg-paper p-4 text-center">
          <div className="font-display text-2xl font-bold break-words">{teamName(s, fo.buzzed)}</div>
          <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${TEAM_FILL[fo.buzzed]}`}>Team {teamNumber(fo.buzzed)}</span>
          {answering && <p className="mt-3 text-sm text-muted">Tap the answer {teamName(s, answering)} gave on the board, or mark it a miss.</p>}
        </div>
        <button type="button" className="pill justify-center" onClick={() => run({ type: "openBuzzers" })}>
          Void this buzz and reopen
        </button>
      </section>
    );
  }
  return (
    <section className="console-card flex flex-col gap-3">
      <h3 className="flex items-center gap-2 font-display text-lg font-bold">
        <SiteIcon name="bolt" className="h-5 w-5" /> Buzz queue
      </h3>
      <p className="py-3 text-center text-muted" role="status">
        {!fo
          ? "Buzzers open during face-offs."
          : fo.open
            ? "● Buzzers open. Waiting for a buzz…"
            : fo.resets > 0
              ? "Both missed. Rotate players, then reopen the buzzers."
              : "Waiting for you to open the buzzers…"}
      </p>
      {fo && (
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold text-brand">Phone trouble? Give the buzz manually</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(["A", "B"] as const).map((t) => (
              <button key={t} type="button" className="pill justify-center" onClick={() => run({ type: "forceBuzz", team: t })}>
                <span className={`h-3 w-3 rounded-full ${TEAM_SWATCH[t]}`} /> {teamName(s, t)}
              </button>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

function TeamsCard({ view, release }: { view: HostView; release: Release }) {
  const s = view.state;
  const [confirm, confirmDialog] = useConfirm();
  const joined = (["A", "B"] as const).filter((t) => s.teams[t].claimed).length;
  return (
    <section className="console-card flex flex-col gap-3">
      {confirmDialog}
      <h3 className="flex items-center gap-2 font-display text-lg font-bold">
        <SiteIcon name="users" className="h-5 w-5" /> Teams ({joined}/2)
      </h3>
      {(["A", "B"] as const).map((t) => {
        const team = s.teams[t];
        const on = view.presence[t];
        return (
          <div key={t}>
            <div className={`text-xs font-bold uppercase ${TEAM_TEXT[t]}`}>Team {teamNumber(t)}</div>
            <div className={`mt-1 flex items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 ${TEAM_TINT[t]}`}>
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate font-medium">{team.named === false ? "Not joined yet" : team.name}</span>
                <span className={`shrink-0 rounded-full border border-line bg-paper px-2 py-0.5 text-[11px] font-bold ${team.claimed && on ? "text-success" : "text-muted"}`}>
                  {!team.claimed ? "no phone" : on ? "live" : "idle"}
                </span>
              </span>
              {team.claimed && (
                <button
                  type="button"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-paper hover:text-strike"
                  aria-label={`Release ${team.name}'s phone`}
                  onClick={async () => {
                    const ok = await confirm({
                      title: `Release ${team.name}'s phone?`,
                      body: "That phone stops being the team buzzer. Another phone can then join for this team with the room code.",
                      confirmLabel: "Release",
                    });
                    if (!ok) return;
                    const id = notify.loading(`Releasing ${team.name}'s phone…`);
                    const ack = await release(t);
                    if (ack.ok) notify.success(`${team.name}'s phone released`, { id, description: "Another phone can join for this team with the room code." });
                    else notify.error(ack.error ?? "Couldn't release the phone.", { id });
                  }}
                >
                  <SiteIcon name="close" className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function InviteCard({ s }: { s: GameState }) {
  const origin = useSyncExternalStore(noopSubscribe, () => location.origin, () => "");
  const displayUrl = `${origin}/display/${s.roomId}`;
  const join = useJoinLink(s.code);
  const [copied, setCopied] = useState<string | null>(null);
  const waiting = !s.teams.A.claimed || !s.teams.B.claimed;
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard blocked on http; the links are visible */
    }
  };
  return (
    <section id="invite" className="console-card flex scroll-mt-40 flex-col items-center gap-3 text-center">
      <h3 className="font-display text-lg font-bold">{waiting ? "Waiting for teams — share to invite" : "Room and board links"}</h3>
      <div className="font-mono text-3xl font-bold tracking-[0.2em] text-brand">{s.code}</div>
      {waiting && join?.qrSvg && <div className="h-40 w-40 [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: join.qrSvg }} />}
      <p className="text-sm text-muted">
        Pack: {s.pack.name}
        {s.pack.practice ? " (practice counts)" : ""}
      </p>
      <div className="flex w-full flex-col gap-2">
        {join && (
          <button type="button" className="pill justify-center" onClick={() => copy(join.joinUrl, "join")}>
            <SiteIcon name="copy" /> {copied === "join" ? "Copied!" : "Copy join link"}
          </button>
        )}
        <button type="button" className="pill justify-center" onClick={() => copy(displayUrl, "board")}>
          <SiteIcon name="link" /> {copied === "board" ? "Copied!" : "Copy TV board link"}
        </button>
      </div>
    </section>
  );
}

// ---------- stage panels ----------

function StagePanel({ s, run, serverNow }: { s: GameState; run: Run; serverNow: () => number }) {
  switch (s.stage) {
    case "lobby":
      return <LobbyPanel s={s} run={run} />;
    case "faceoff":
      return <FaceoffPanel s={s} run={run} />;
    case "playOrPass":
      return <PlayOrPassPanel s={s} run={run} />;
    case "play":
    case "steal":
      return <PlayPanel s={s} run={run} />;
    case "roundResult":
      return <RoundResultPanel s={s} run={run} />;
    case "suddenDeath":
      return <SuddenDeathPanel s={s} run={run} />;
    case "fmSetup":
      return <FmSetupPanel s={s} run={run} />;
    case "fmTurn":
      return <FmTurnPanel s={s} run={run} serverNow={serverNow} />;
    case "fmJudge":
      return <FmJudgePanel s={s} run={run} />;
    case "fmReveal":
      return <FmRevealPanel s={s} run={run} />;
    case "final":
      return <FinalPanel />;
  }
}

function LobbyPanel({ s, run }: { s: GameState; run: Run }) {
  const ready = s.teams.A.claimed && s.teams.B.claimed;
  return (
    <>
      <ActionBar hint={ready ? "Both teams are in. Start the first face-off when the room is ready." : "Waiting for both teams to join. Put the TV board up so they can scan the QR code."}>
        <button type="button" className="btn-primary text-lg" disabled={!ready} onClick={() => run({ type: "start" })}>
          <SiteIcon name="users" className="h-5 w-5" /> Start first face-off
        </button>
      </ActionBar>
      <section className="console-card flex flex-col gap-3">
        <h2 className="font-display text-[26px] leading-tight font-bold">Get the room ready</h2>
        <ol className="list-decimal space-y-1.5 pl-5 text-muted">
          <li>Open the TV board on the laptop and press Fullscreen.</li>
          <li>Each team scans the QR code with one phone and types its team name.</li>
          <li>Start when both teams show as live.</li>
        </ol>
        <a href={`/display/${s.roomId}`} target="_blank" rel="noopener" className="btn-accent">
          <SiteIcon name="tv" className="h-5 w-5" /> Open TV board
        </a>
      </section>
      <section className="console-card flex flex-col gap-2">
        <RulesEditor value={gameRules(s)} onChange={(rules) => void run({ type: "setRules", rules })} packQuestions={s.pack.main.length} />
        <p className="text-xs text-muted">Changes apply right away. The rules lock when you start the game.</p>
      </section>
    </>
  );
}

function FaceoffPanel({ s, run }: { s: GameState; run: Run }) {
  const r = s.round!;
  const q = s.pack.main[r.index];
  const fo = r.faceoff;
  const shown = r.promptShown !== false;
  const answering = faceoffAnswering(fo);
  const downLine = gameRules(s).faceoffAlternateOnDoubleMiss && fo.resets > 0 && fo.buzzed !== null;
  const firstRank = fo.first?.answerId ? q.answers.findIndex((a) => a.id === fo.first!.answerId) + 1 : null;
  const hint = answering ? (
    <>
      Tap the answer <TeamChip s={s} team={answering} /> gave on the board below
      {fo.first && <> (to win they must beat {firstRank ? `No. ${firstRank}` : "a miss"})</>}, or mark it a miss.
      {downLine && !fo.first && <> Both missed, so go down the line, alternating teams, until someone finds an answer.</>}
    </>
  ) : fo.open ? (
    "Buzzers are open. Waiting for a team to buzz in…"
  ) : shown ? (
    "The question is on the TV. Open the buzzers so teams can buzz in."
  ) : (
    "Read the question aloud first. It stays hidden on the TV until you show it, and the phones only show the buzzer."
  );
  return (
    <>
      <ActionBar hint={hint}>
        {answering ? (
          <button type="button" className="btn-danger text-lg" onClick={() => run({ type: "faceoffJudge", answerId: null })}>
            ✕ Not on the board
          </button>
        ) : (
          <>
            {!shown && (
              <button type="button" className="btn-accent text-lg" onClick={() => run({ type: "showQuestion", visible: true })}>
                <SiteIcon name="tv" className="h-5 w-5" /> Show question on TV
              </button>
            )}
            <button type="button" className={fo.open || !shown ? "btn-secondary" : "btn-primary text-lg"} onClick={() => run({ type: "openBuzzers" })}>
              <SiteIcon name="bolt" className="h-5 w-5" /> {fo.open ? "Reopen buzzers (new window)" : "Open buzzers"}
            </button>
          </>
        )}
      </ActionBar>
      <QuestionCard label={`Round ${r.index + 1} · ${r.multiplier}× · read aloud`} text={q.prompt} badge={promptBadge(shown)}>
        <PromptToggle shown={shown} run={run} />
        <AnswerKey q={q} revealed={r.revealed} onPick={answering ? (id) => run({ type: "faceoffJudge", answerId: id }) : undefined} verb="They said this" />
      </QuestionCard>
    </>
  );
}

function PlayOrPassPanel({ s, run }: { s: GameState; run: Run }) {
  const r = s.round!;
  const w = r.faceoffWinner!;
  const q = s.pack.main[r.index];
  return (
    <>
      <ActionBar
        hint={
          <>
            <TeamChip s={s} team={w} /> won the face-off. Ask them: play or pass?
          </>
        }
      >
        <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "playOrPass", choice: "play" })}>
          Play
        </button>
        <button type="button" className="btn-accent text-lg" onClick={() => run({ type: "playOrPass", choice: "pass" })}>
          Pass
        </button>
        <button type="button" className="btn-secondary" onClick={() => run({ type: "faceoffOverride", team: w === "A" ? "B" : "A" })}>
          Ruling: {teamName(s, w === "A" ? "B" : "A")} won instead
        </button>
      </ActionBar>
      <QuestionCard text={q.prompt} badge={{ text: "Visible to players", tone: "blue" }}>
        <AnswerKey q={q} revealed={r.revealed} />
      </QuestionCard>
    </>
  );
}

function PlayPanel({ s, run }: { s: GameState; run: Run }) {
  const r = s.round!;
  const q = s.pack.main[r.index];
  const steal = s.stage === "steal";
  const stealer: TeamId = r.control === "A" ? "B" : "A";
  const base = r.scored.reduce((n, id) => n + (q.answers.find((a) => a.id === id)?.points ?? 0), 0);
  return (
    <>
      <ActionBar
        hint={
          <div className="flex flex-col gap-2">
            <span>
              {steal ? (
                <>
                  <TeamChip s={s} team={stealer} /> get one guess to steal. Tap their answer on the board, or mark the steal failed.
                </>
              ) : (
                <>
                  <TeamChip s={s} team={r.control!} /> are playing. Tap answers on the board to reveal them. Use Strike for a wrong answer.
                </>
              )}
            </span>
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Strikes: <span className="font-bold text-strike">{"✕".repeat(Math.min(r.strikes, 3)) || "none"}</span>
              </span>
              <span>
                Round points pool:{" "}
                <span className="badge-accent tabular">
                  {base * r.multiplier} pts{r.multiplier > 1 ? ` (${base} × ${r.multiplier})` : ""}
                </span>
              </span>
            </span>
          </div>
        }
      >
        {steal ? (
          <button type="button" className="btn-danger text-lg" onClick={() => run({ type: "stealJudge", answerId: null })}>
            ✕ Steal fails
          </button>
        ) : (
          <button type="button" className="btn-danger text-lg" onClick={() => run({ type: "strike" })}>
            ✕ Wrong answer (strike {r.strikes + 1}/3)
          </button>
        )}
      </ActionBar>
      <QuestionCard text={q.prompt} badge={{ text: "Visible to players", tone: "blue" }}>
        <AnswerKey
          q={q}
          revealed={r.revealed}
          onPick={(id) => run(steal ? { type: "stealJudge", answerId: id } : { type: "reveal", answerId: id })}
          verb={steal ? "Steal with this answer" : "Reveal answer"}
        />
      </QuestionCard>
    </>
  );
}

function RoundResultPanel({ s, run }: { s: GameState; run: Run }) {
  const r = s.round!;
  const q = s.pack.main[r.index];
  const hidden = q.answers.filter((a) => !r.revealed.includes(a.id)).length;
  const hasFm = s.pack.fastMoney.length > 0;
  const rounds = roundCount(s);
  const moreRounds = r.index + 1 < rounds;
  // Reached the target with rounds left: the moderator decides whether to play on.
  const canPlayOn = !!s.winner && moreRounds && gameRules(s).canPlayOnAfterTarget;
  const nextLabel = s.winner
    ? hasFm
      ? `End main game: ${teamName(s, s.winner)} to Fast Money`
      : `End game: ${teamName(s, s.winner)} win`
    : moreRounds
      ? `Start round ${r.index + 2} face-off`
      : "Start Sudden Death";
  return (
    <>
      <ActionBar
        hint={
          <>
            <TeamChip s={s} team={r.awardedTo!} /> won <strong className="tabular">{r.awardedPoints}</strong> points{r.steal?.answerId ? " with a steal!" : "."}
            {s.winner && (
              <span className="mt-1 block font-semibold text-success">
                ✓ {teamName(s, s.winner)} {s.winner === r.awardedTo ? "reached" : "lead past"} {gameRules(s).target}.{" "}
                {canPlayOn
                  ? `Ask the room: end the main game now${hasFm ? " and go to Fast Money" : ""}, or play round ${r.index + 2}? If you play on, the higher score after round ${rounds} wins.`
                  : hasFm
                    ? "They play Fast Money."
                    : "They win the game."}
              </span>
            )}
            {hidden > 0 && <span className="mt-1 block">Optional: show the rest of the board for the room. No points.</span>}
          </>
        }
      >
        {hidden > 0 && (
          <button type="button" className="btn-secondary" onClick={() => run({ type: "revealRemaining" })}>
            Show all answers
          </button>
        )}
        {canPlayOn && (
          <button type="button" className="btn-accent text-lg" onClick={() => run({ type: "playOn" })}>
            Play on: round {r.index + 2}
          </button>
        )}
        <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "next" })}>
          {nextLabel}
        </button>
      </ActionBar>
      <QuestionCard text={q.prompt} badge={{ text: "Round complete", tone: "accent" }}>
        <AnswerKey q={q} revealed={r.revealed} onPick={hidden > 0 ? (id) => run({ type: "revealRemaining", answerId: id }) : undefined} verb="Show on board" />
      </QuestionCard>
    </>
  );
}

function SuddenDeathPanel({ s, run }: { s: GameState; run: Run }) {
  const sd = s.suddenDeath!;
  const q = s.pack.suddenDeath[sd.questionIndex] as Question | undefined;
  const fo = sd.faceoff;
  const answering = faceoffAnswering(fo);
  const shown = sd.promptShown !== false;
  const hint = sd.winner ? (
    <>
      <TeamChip s={s} team={sd.winner} /> win Sudden Death{sd.awardedPoints ? ` (+${sd.awardedPoints})` : ""}!
    </>
  ) : sd.exhausted ? (
    q
      ? "The prepared questions are used up. Sudden Death keeps going: write another question below."
      : "This pack has no Sudden Death questions. Write one below to start the tie-breaker."
  ) : answering ? (
    <>
      Judge <TeamChip s={s} team={answering} />: did they name the No. 1 answer?
    </>
  ) : fo.open ? (
    "Buzzers are open. Waiting for a team to buzz in…"
  ) : fo.resets > 0 ? (
    "Both missed. Call up the next pair, read the same question again, and open the buzzers."
  ) : shown ? (
    "The question is on the TV. Open the buzzers. Only the No. 1 answer counts."
  ) : (
    "Read the question aloud, then show it on the TV and open the buzzers. Only the No. 1 answer counts."
  );
  const hasNext = sd.questionIndex + 1 < s.pack.suddenDeath.length;
  return (
    <>
      <ActionBar hint={hint}>
        {sd.winner ? (
          <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "next" })}>
            {s.pack.fastMoney.length > 0 ? "Go to Fast Money" : "Finish game"}
          </button>
        ) : sd.exhausted ? null : answering ? (
          <>
            <button type="button" className="btn-danger text-lg" onClick={() => run({ type: "sdJudge", hit: false })}>
              ✕ Miss
            </button>
            <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "sdJudge", hit: true })}>
              ✓ No. 1 answer
            </button>
          </>
        ) : (
          <>
            {!shown && (
              <button type="button" className="btn-accent text-lg" onClick={() => run({ type: "showQuestion", visible: true })}>
                <SiteIcon name="tv" className="h-5 w-5" /> Show question on TV
              </button>
            )}
            <button type="button" className={fo.open || !shown ? "btn-secondary" : "btn-primary text-lg"} onClick={() => run({ type: "openBuzzers" })}>
              <SiteIcon name="bolt" className="h-5 w-5" /> {fo.open ? "Reopen buzzers" : "Open buzzers"}
            </button>
            {!fo.open && !fo.buzzed && (
              <button type="button" className="btn-secondary" onClick={() => run({ type: "sdNextQuestion" })}>
                {hasNext ? "Use another question" : "Write a new question"}
              </button>
            )}
          </>
        )}
      </ActionBar>
      {sd.exhausted && !sd.winner ? (
        <SdQuestionForm run={run} />
      ) : (
        q && (
          <SuddenDeathQuestion q={q} index={sd.questionIndex} total={s.pack.suddenDeath.length} badge={sd.winner ? undefined : promptBadge(shown)}>
            {!sd.winner && <PromptToggle shown={shown} run={run} />}
          </SuddenDeathQuestion>
        )
      )}
    </>
  );
}

/** Writes a Sudden Death question on the spot when the prepared ones run out. */
function SdQuestionForm({ run }: { run: Run }) {
  const [prompt, setPrompt] = useState("");
  const [label, setLabel] = useState("");
  const [points, setPoints] = useState("");
  const [aliases, setAliases] = useState("");
  const count = Number.parseInt(points, 10);
  const ready = prompt.trim() && label.trim() && count >= 1 && count <= RULES.surveySize;
  return (
    <form
      className="console-card flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ready) return;
        const ok = await run({
          type: "sdAddQuestion",
          prompt: prompt.trim(),
          answer: {
            label: label.trim(),
            points: count,
            aliases: aliases
              .split(",")
              .map((a) => a.trim())
              .filter(Boolean),
          },
        });
        if (ok) {
          setPrompt("");
          setLabel("");
          setPoints("");
          setAliases("");
        }
      }}
    >
      <div>
        <div className="text-xs font-semibold tracking-wide text-muted uppercase">New Sudden Death question</div>
        <p className="text-sm text-muted">Only you see this. Players see the question once you add it; the answer stays hidden until a team names it.</p>
      </div>
      <div>
        <label className="label" htmlFor="sd-prompt">
          Question
        </label>
        <textarea id="sd-prompt" className="input" rows={2} maxLength={300} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Name something…" />
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <div>
          <label className="label" htmlFor="sd-label">
            No. 1 answer
          </label>
          <input id="sd-label" className="input" maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} autoComplete="off" />
        </div>
        <div>
          <label className="label" htmlFor="sd-points">
            Its count
          </label>
          <input id="sd-points" className="input" inputMode="numeric" value={points} onChange={(e) => setPoints(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="1–100" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="sd-aliases">
          Also accept <span className="font-normal text-muted">(optional, comma separated)</span>
        </label>
        <input id="sd-aliases" className="input" value={aliases} onChange={(e) => setAliases(e.target.value)} autoComplete="off" />
      </div>
      <button className="btn-primary text-lg" disabled={!ready}>
        Add question and continue
      </button>
    </form>
  );
}

function SuddenDeathQuestion({
  q,
  index,
  total,
  badge,
  children,
}: {
  q: Question;
  index: number;
  total: number;
  badge?: { text: string; tone: "accent" | "blue" };
  children?: React.ReactNode;
}) {
  const top = q.answers[0];
  return (
    <>
      <QuestionCard label={`Sudden Death · reserve ${index + 1} of ${total} · No. 1 only`} text={q.prompt} badge={badge ?? { text: "No. 1 only", tone: "accent" }}>
        {children}
        <div className="overflow-hidden rounded-[12px] border-2 border-brand bg-brand-wash">
          <div className="flex items-center gap-3 px-4 py-3">
            <span className="font-display text-xl font-bold text-brand">#1</span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-medium">{top.label}</span>
              {top.aliases.length > 0 && <span className="block text-sm text-muted">also: {top.aliases.join(", ")}</span>}
            </span>
            <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 text-xs font-bold tabular">{top.points} pts</span>
          </div>
        </div>
      </QuestionCard>
    </>
  );
}

// ---------- Fast Money ----------

function FmSetupPanel({ s, run }: { s: GameState; run: Run }) {
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [away, setAway] = useState(false);
  return (
    <>
      <ActionBar hint="Enter both players, send player 2 out of the room, then begin.">
        <button
          type="button"
          className="btn-primary text-lg"
          disabled={!p1.trim() || !p2.trim() || !away}
          onClick={() => run({ type: "fmBegin", players: [p1.trim(), p2.trim()], secondPlayerAway: true })}
        >
          Begin player 1
        </button>
      </ActionBar>
      <section className="console-card flex flex-col gap-4">
        <h2 className="font-display text-[26px] leading-tight font-bold">
          Fast Money: <TeamChip s={s} team={s.winner!} />
        </h2>
        <p className="text-muted">
          Player 1 gets {gameRules(s).fastMoneySeconds[0]} seconds, player 2 gets {gameRules(s).fastMoneySeconds[1]}. Same five questions. {gameRules(s).fastMoneyTarget}+ combined wins.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="p1">
              Player 1
            </label>
            <input id="p1" className="input" value={p1} onChange={(e) => setP1(e.target.value)} maxLength={40} />
          </div>
          <div>
            <label className="label" htmlFor="p2">
              Player 2
            </label>
            <input id="p2" className="input" value={p2} onChange={(e) => setP2(e.target.value)} maxLength={40} />
          </div>
        </div>
        <label className="flex min-h-12 items-start gap-3 rounded-[12px] border border-line p-3">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-brand" checked={away} onChange={(e) => setAway(e.target.checked)} />
          <span>Player 2 is out of hearing range and cannot see the board.</span>
        </label>
      </section>
    </>
  );
}

function FmTurnPanel({ s, run, serverNow }: { s: GameState; run: Run; serverNow: () => number }) {
  const fm = s.fastMoney!;
  const turn = fm.turns[fm.turn];
  const running = turn.status === "running";
  const now = useServerClock(running, serverNow);
  const left = running ? secondsLeft(turn.deadline, now) : gameRules(s).fastMoneySeconds[fm.turn];
  const qi = turn.current;
  const q = s.pack.fastMoney[qi];
  const p1 = fm.turn === 1 ? fm.turns[0].responses[qi] : null;
  const [text, setText] = useState("");
  const guess = text.trim() ? matchAnswer(q, text) : null;

  async function capture(answerId?: string) {
    const ok = await run({ type: "fmCapture", question: qi, text: text.trim(), answerId: answerId ?? null });
    if (ok) setText("");
  }

  return (
    <>
      <ActionBar hint={turn.duplicateCues > 0 ? `Duplicate cues this turn: ${turn.duplicateCues}` : turn.status === "ready" ? "Start the clock as you begin reading question 1, then ask all five without stopping." : "Type what they say, or tap a survey answer. Pass skips the question; passed questions come back after question 5 while time remains."}>
        {turn.status === "ready" ? (
          <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "fmStartClock" })}>
            ▶ Start {gameRules(s).fastMoneySeconds[fm.turn]}s clock and ask question 1
          </button>
        ) : (
          <>
            <button type="button" className="btn-secondary" onClick={() => run({ type: "fmEndTurn" })}>
              End turn
            </button>
            <button type="button" className="btn-accent" onClick={() => run({ type: "fmPass", question: qi })}>
              Pass ↷
            </button>
            {fm.turn === 1 && (
              <button type="button" className="btn-danger" onClick={() => run({ type: "fmDuplicate" })}>
                Duplicate
              </button>
            )}
          </>
        )}
      </ActionBar>
      <section className="console-card flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold tracking-wide text-muted uppercase">Player {fm.turn + 1}</div>
          <div className="truncate font-display text-2xl font-bold">{fm.players[fm.turn]}</div>
        </div>
        <div className={`rounded-[12px] px-4 py-1 font-display text-4xl font-bold tabular ${running && left <= 5 ? "bg-strike text-white" : "bg-canvas"}`} role="timer">
          {left}s
        </div>
      </section>

      {turn.status === "ready" ? (
        <QuestionCard label="Question 1: start the clock as you begin reading it" text={s.pack.fastMoney[0].prompt}>
          {fm.turn === 1 && <p className="text-muted">Player 1&apos;s answers are hidden on the board.</p>}
        </QuestionCard>
      ) : (
        <QuestionCard label={`Question ${qi + 1} of 5${turn.passed[qi] ? " · passed earlier" : ""}`} text={q.prompt}>
          {p1 && p1.text && (
            <p className="rounded-[12px] border border-accent-soft bg-accent-wash px-3 py-2 text-sm">
              Player 1 said <strong>{p1.text}</strong>. The same answer is a duplicate.
            </p>
          )}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) void capture();
            }}
          >
            <input className="input text-lg" aria-label="What they said" placeholder="Type what they said" value={text} onChange={(e) => setText(e.target.value)} autoFocus autoComplete="off" />
            <button className="btn-primary shrink-0" disabled={!text.trim()}>
              Record
            </button>
          </form>
          {guess && <p className="text-sm font-semibold text-success">✓ Matches “{guess.label}”</p>}
          <div className="flex flex-wrap gap-2" aria-label="Survey answers">
            {q.answers.map((a) => (
              <button key={a.id} type="button" className="pill" onClick={() => capture(a.id)}>
                {a.label} <span className="tabular text-muted">{a.points}</span>
              </button>
            ))}
          </div>
        </QuestionCard>
      )}

      <ol className="console-card flex flex-col gap-1 !p-2 text-sm">
        {turn.responses.map((r, i) => (
          <li key={i} className={`flex min-h-10 items-center gap-3 rounded-lg px-3 ${i === qi && running ? "bg-surface-tint font-semibold" : ""}`}>
            <span className="w-6 text-muted">Q{i + 1}</span>
            <span className="flex-1">{r ? r.text : turn.passed[i] ? <em className="text-muted">passed</em> : ""}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

function fmTotal(turn: { responses: ({ points: number } | null)[] }) {
  return turn.responses.reduce((n, r) => n + (r?.points ?? 0), 0);
}

function FmJudgePanel({ s, run }: { s: GameState; run: Run }) {
  const fm = s.fastMoney!;
  const turn = fm.turns[fm.turn];
  const chip = (on: boolean, tone: "brand" | "strike") =>
    `rounded-[10px] border-2 px-3 min-h-11 text-sm font-semibold ${on ? (tone === "brand" ? "border-brand bg-brand text-on-brand" : "border-strike bg-strike text-white") : "border-line bg-paper"}`;
  return (
    <>
      <ActionBar
        hint={
          <>
            Score {fm.players[fm.turn]}&apos;s answers: match each response to a survey entry. Turn total <strong className="tabular">{fmTotal(turn)}</strong>.
          </>
        }
      >
        <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "fmConfirmJudging" })}>
          Lock scores and reveal
        </button>
      </ActionBar>
      {turn.responses.map((r, qi) => {
        const q = s.pack.fastMoney[qi];
        if (!r) return null;
        return (
          <section key={qi} className="console-card flex flex-col gap-2">
            <div className="flex justify-between gap-2 text-sm text-muted">
              <span>
                Q{qi + 1}. {q.prompt}
              </span>
              <span className="font-display text-lg font-bold text-ink tabular">{r.points}</span>
            </div>
            <div className="text-lg font-semibold">{r.text || <em className="text-muted">No answer (0)</em>}</div>
            {r.text && (
              <div className="flex flex-wrap gap-2">
                {q.answers.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => run({ type: "fmJudge", question: qi, judgement: "match", answerId: a.id })}
                    className={chip(r.judgement === "match" && r.answerId === a.id, "brand")}
                    aria-pressed={r.judgement === "match" && r.answerId === a.id}
                  >
                    {a.label} {a.points}
                  </button>
                ))}
                <button type="button" onClick={() => run({ type: "fmJudge", question: qi, judgement: "none" })} className={chip(r.judgement === "none", "strike")} aria-pressed={r.judgement === "none"}>
                  No match 0
                </button>
                {fm.turn === 1 && (
                  <button
                    type="button"
                    onClick={() => run({ type: "fmJudge", question: qi, judgement: "duplicate" })}
                    className={chip(r.judgement === "duplicate", "strike")}
                    aria-pressed={r.judgement === "duplicate"}
                  >
                    Duplicate 0
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}

function FmRevealPanel({ s, run }: { s: GameState; run: Run }) {
  const fm = s.fastMoney!;
  const turn = fm.turns[fm.turn];
  const done = turn.responses.every((r) => r && r.revealStep === 2);
  const revealedTotal = (t: typeof turn) => t.responses.reduce((n, r) => n + (r && r.revealStep === 2 ? r.points : 0), 0);
  const combined = revealedTotal(fm.turns[0]) + (fm.turn === 1 ? revealedTotal(fm.turns[1]) : 0);
  const [back, setBack] = useState(false);
  return (
    <>
      <ActionBar
        hint={
          <>
            Reveal {fm.players[fm.turn]}&apos;s answers one at a time. On the board: <strong className="tabular">{combined}</strong> of {gameRules(s).fastMoneyTarget}
            {fm.won ? <span className="font-semibold text-success"> ✓ Won</span> : ""}
          </>
        }
      >
        {!done ? (
          <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "fmRevealNext" })}>
            Reveal next
          </button>
        ) : fm.turn === 0 && !fm.p1Hidden ? (
          <button type="button" className="btn-accent text-lg" onClick={() => run({ type: "fmHideFirst" })}>
            Hide player 1&apos;s answers
          </button>
        ) : (
          <button type="button" className="btn-primary text-lg" disabled={!back} onClick={() => run({ type: "fmStartSecond", secondPlayerBack: true })}>
            Begin player 2
          </button>
        )}
      </ActionBar>
      <section className="console-card flex flex-col gap-2">
        <h2 className="font-display text-2xl font-bold">{fm.players[fm.turn]}&apos;s answers</h2>
        <ol className="flex flex-col gap-1.5">
          {turn.responses.map((r, i) => (
            <li key={i} className={`flex min-h-11 items-center justify-between rounded-[10px] border-2 px-3 ${r!.revealStep === 2 ? "border-brand bg-brand-wash" : "border-line"}`}>
              <span className={r!.revealStep >= 1 ? "font-semibold" : "text-muted"}>
                {r!.text || "(no answer)"} {r!.revealStep === 0 && <span className="text-xs">· hidden</span>}
              </span>
              <span className={`font-display font-bold tabular ${r!.revealStep === 2 ? "" : "text-muted"}`}>{r!.points}</span>
            </li>
          ))}
        </ol>
        {done && fm.turn === 0 && fm.p1Hidden && (
          <label className="flex min-h-12 items-start gap-3 rounded-[12px] border border-line p-3">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-brand" checked={back} onChange={(e) => setBack(e.target.checked)} />
            <span>Player 2 is back and player 1&apos;s answers are hidden.</span>
          </label>
        )}
      </section>
    </>
  );
}

// ---------- game over ----------

const dialogEvent = "ff:show-final";

function FinalPanel() {
  return (
    <ActionBar hint="Game over! The final scores are on the TV board and both phones.">
      <button type="button" className="btn-secondary" onClick={() => window.dispatchEvent(new Event(dialogEvent))}>
        <SiteIcon name="trophy" className="h-5 w-5" /> View final results
      </button>
      <Link href="/host/games/survey-says" className="btn-primary text-lg">
        <SiteIcon name="plus" className="h-5 w-5" /> Create new game
      </Link>
    </ActionBar>
  );
}

/** "Game Complete!" summary, shown when the game ends and on demand after. */
function GameOverDialog({ s }: { s: GameState }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(dialogEvent, show);
    return () => window.removeEventListener(dialogEvent, show);
  }, []);
  if (!open) return null;
  const leader = finalLeader(s);
  const fm = s.fastMoney;
  const total = fm ? fmTotal(fm.turns[0]) + fmTotal(fm.turns[1]) : 0;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4" role="dialog" aria-modal="true" aria-labelledby="final-title">
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", visualDuration: 0.22, bounce: 0.25 }}
        className="w-full max-w-2xl rounded-[16px] bg-paper p-6 shadow-[0_24px_60px_#0f172a40]">
        <div className="flex items-start justify-between gap-3">
          <h2 id="final-title" className="flex items-center gap-2 font-display text-3xl font-bold">
            <SiteIcon name="trophy" className="h-8 w-8 text-accent-edge" /> Game Complete!
          </h2>
          <button type="button" className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-canvas" aria-label="Close" onClick={() => setOpen(false)}>
            <SiteIcon name="close" className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-1 text-muted">
          {leader ? (
            <>
              <strong className={TEAM_TEXT[leader]}>{teamName(s, leader)}</strong> {s.endedEarly && !s.winner ? "were ahead when the game ended" : "won the game"}.
            </>
          ) : (
            "It's a tie!"
          )}
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {(["A", "B"] as const).map((t) => {
            const won = leader === t;
            return (
              <div key={t} className={`relative rounded-[14px] border-2 p-4 ${won ? "border-accent bg-accent-wash" : "border-line"}`}>
                {won && <SiteIcon name="crown" className="absolute top-4 right-4 h-6 w-6 text-accent-edge" />}
                <div className={`text-lg font-semibold ${TEAM_TEXT[t]}`}>{teamName(s, t)}</div>
                <div className={`font-display text-4xl font-bold tabular ${won ? "text-accent-edge" : "text-ink"}`}>{s.teams[t].score}</div>
                <div className="text-sm text-muted">Team {teamNumber(t)}</div>
              </div>
            );
          })}
        </div>
        {fm && (
          <p className="mt-4 rounded-[12px] border border-accent-soft bg-accent-wash p-3 text-sm">
            Fast Money <strong className="tabular">{total}</strong> of {gameRules(s).fastMoneyTarget}:{" "}
            {fm.won ? <span className="font-semibold text-success">✓ bonus won{s.prize ? `: ${s.prize}` : ""}</span> : "short of the target."}
          </p>
        )}
        <div className="mt-6 grid gap-2 border-t border-line pt-5 sm:grid-cols-2">
          <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
            Close
          </button>
          <Link href="/host" className="btn-primary">
            <SiteIcon name="plus" className="h-5 w-5" /> Create new game
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

// ---------- tools ----------

function Tools({ s, run }: { s: GameState; run: Run }) {
  const [delta, setDelta] = useState<Record<TeamId, string>>({ A: "", B: "" });
  const [names, setNames] = useState<Record<TeamId, string>>({ A: "", B: "" });
  return (
    <details id="tools" className="console-card scroll-mt-40">
      <summary className="cursor-pointer font-display text-lg font-bold">Moderator tools</summary>
      <div className="mt-4 flex flex-col gap-5">
        <div>
          <div className="label">Rename a team</div>
          <p className="mb-2 text-sm text-muted">For typos or names that don&apos;t suit the room.</p>
          {(["A", "B"] as const)
            .filter((t) => s.teams[t].named !== false)
            .map((t) => (
              <form
                key={t}
                className="mb-2 flex items-center gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!names[t].trim()) return;
                  if (await run({ type: "renameTeam", team: t, name: names[t] })) setNames({ ...names, [t]: "" });
                }}
              >
                <span className={`h-8 w-1.5 shrink-0 rounded-full ${TEAM_SWATCH[t]}`} />
                <input
                  className="input"
                  aria-label={`New name for ${teamName(s, t)}`}
                  placeholder={teamName(s, t)}
                  maxLength={30}
                  value={names[t]}
                  onChange={(e) => setNames({ ...names, [t]: e.target.value })}
                />
                <button className="pill shrink-0" disabled={!names[t].trim()}>
                  Rename
                </button>
              </form>
            ))}
        </div>
        <div>
          <div className="label">Score correction</div>
          {(["A", "B"] as const).map((t) => (
            <form
              key={t}
              className="mb-2 flex items-center gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const n = Number.parseInt(delta[t], 10);
                if (!Number.isFinite(n) || n === 0) return;
                if (await run({ type: "adjustScore", team: t, delta: n })) setDelta({ ...delta, [t]: "" });
              }}
            >
              <span className={`h-8 w-1.5 shrink-0 rounded-full ${TEAM_SWATCH[t]}`} />
              <span className="w-24 truncate text-sm font-semibold">{teamName(s, t)}</span>
              <input
                className="input"
                inputMode="numeric"
                aria-label={`Points to add for ${teamName(s, t)}`}
                placeholder="+10 or -10"
                value={delta[t]}
                onChange={(e) => setDelta({ ...delta, [t]: e.target.value })}
              />
              <button className="pill shrink-0">Apply</button>
            </form>
          ))}
        </div>
        <div>
          <div className="label">Game log</div>
          <ol className="max-h-56 overflow-auto rounded-[12px] bg-canvas p-3 text-sm text-muted">
            {[...s.log].reverse().map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ol>
        </div>
        <p className="text-sm text-muted">
          Rules: boards {gameRules(s).multipliers.join("×, ")}×. Target {gameRules(s).target}{gameRules(s).canPlayOnAfterTarget ? " (play on allowed)" : ""}. Sudden Death awards No. 1 ×{gameRules(s).suddenDeathMultiplier}. Fast Money{" "}
          {gameRules(s).fastMoneySeconds.join("/")}s, {gameRules(s).fastMoneyTarget}+ wins.
        </p>
      </div>
    </details>
  );
}

/**
 * A command that didn't apply. Game-rule rejections (stale screen, buzzers
 * locked) are normal play, so they warn; lost connections and permission
 * errors are real failures. Successes get no toast: the board shows them, and
 * a toast per tap would bury the console mid-round. One shared ID, so quick
 * taps replace the toast instead of stacking.
 */
function showRejection(ack: Ack) {
  const message = ack.error ?? "That didn't go through.";
  if (ack.code === "server" || ack.code === "forbidden") notify.error(message, { id: COMMAND_TOAST });
  else notify.warning(message, { id: COMMAND_TOAST });
}

const COMMAND_TOAST = "host-command";
