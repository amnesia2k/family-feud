"use client";

import Link from "next/link";
import { use, useState, useSyncExternalStore } from "react";
import { TEAM_FILL, TEAM_SWATCH } from "@/components/board.tsx";
import { useConfirm } from "@/components/confirm-dialog.tsx";
import { secondsLeft, useGameSocket, useServerClock } from "@/lib/client.ts";
import { matchAnswer } from "@/shared/pack.ts";
import type { HostCommand } from "@/shared/protocol.ts";
import { RULES } from "@/shared/rules.ts";
import { faceoffAnswering } from "@/shared/types.ts";
import type { FaceoffState, GameState, Question, TeamId } from "@/shared/types.ts";
import type { HostView } from "@/shared/views.ts";

type Run = (cmd: HostCommand) => Promise<boolean>;
const noopSubscribe = () => () => {};

export default function HostConsole({ params }: { params: Promise<{ room: string }> }) {
  const { room } = use(params);
  const { view, status, denial, send, release, serverNow } = useGameSocket<HostView>("host", room, (v) => v.state.revision);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status === "denied") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
        <h1 className="font-display text-3xl font-black">{denial === "room-not-found" ? "Room not found" : "Not your room"}</h1>
        <p className="text-muted">
          {denial === "room-not-found"
            ? "This room does not exist."
            : "This phone is not the moderator for this room. Use the recovery code on the moderator home page to take over."}
        </p>
        <Link href="/host" className="btn-primary">
          Moderator home
        </Link>
      </main>
    );
  }
  if (!view) return <main className="flex min-h-dvh items-center justify-center text-muted">Connecting to room…</main>;

  const s = view.state;
  const online = status === "online";
  const run: Run = async (cmd) => {
    setBusy(true);
    const ack = await send(cmd, s.stageId);
    setBusy(false);
    setError(ack.ok ? null : (ack.error ?? "Rejected."));
    return ack.ok;
  };

  return (
    <main className="flex min-h-dvh flex-col pb-44">
      <TopBar view={view} online={online} />
      <div className="mx-auto flex w-full max-w-xl flex-col gap-3 p-3">
        {!online && <p className="rounded-xl border-2 border-strike bg-paper p-3 text-sm font-semibold text-strike">↻ Reconnecting. Controls are paused.</p>}
        {error && (
          <button onClick={() => setError(null)} className="rounded-xl border-2 border-strike bg-paper p-3 text-left text-sm font-semibold text-strike">
            ✕ {error} <span className="font-normal text-muted">(tap to dismiss)</span>
          </button>
        )}
        <RecoveryNotice roomId={s.roomId} />
        <fieldset disabled={busy || !online} className="contents">
          <StagePanel s={s} run={run} serverNow={serverNow} />
          <RoomInfo s={s} open={s.stage === "lobby"} />
          <Tools s={s} run={run} release={release} setError={setError} />
        </fieldset>
      </div>
    </main>
  );
}

// ---------- chrome ----------

function phaseLabel(s: GameState): string {
  const r = s.round;
  switch (s.stage) {
    case "lobby":
      return "Lobby";
    case "faceoff":
      return `Round ${r!.index + 1} · ${r!.multiplier}× · Face-off`;
    case "playOrPass":
      return `Round ${r!.index + 1} · Play or pass`;
    case "play":
      return `Round ${r!.index + 1} · ${r!.multiplier}× · Playing`;
    case "steal":
      return `Round ${r!.index + 1} · Steal`;
    case "roundResult":
      return `Round ${r!.index + 1} · Result`;
    case "suddenDeath":
      return "Sudden Death";
    case "fmSetup":
      return "Fast Money · Setup";
    case "fmTurn":
      return `Fast Money · Player ${s.fastMoney!.turn + 1}`;
    case "fmJudge":
      return `Fast Money · Scoring P${s.fastMoney!.turn + 1}`;
    case "fmReveal":
      return `Fast Money · Reveal P${s.fastMoney!.turn + 1}`;
    case "final":
      return "Game over";
  }
}

function TopBar({ view, online }: { view: HostView; online: boolean }) {
  const s = view.state;
  return (
    <header className="sticky top-0 z-20 border-b-2 border-line bg-paper pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-xl flex-col gap-2 px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-display text-lg font-black">{phaseLabel(s)}</span>
          <span className="flex shrink-0 items-center gap-2 text-sm">
            <span className="font-display font-black tracking-widest text-royal">{s.code}</span>
            <span className={`font-semibold ${online ? "text-success" : "text-strike"}`}>{online ? "● Live" : "↻ Offline"}</span>
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(["A", "B"] as const).map((t) => {
            const team = s.teams[t];
            const connected = view.presence[t];
            return (
              <div key={t} className={`flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 ${TEAM_FILL[t]}`}>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{team.name}</span>
                  <span className="block text-xs font-semibold opacity-90">{!team.claimed ? (team.named === false ? "○ Not joined" : "○ No phone") : connected ? "● Phone on" : "↻ Phone off"}</span>
                </span>
                <span className="font-display text-2xl font-black tabular">{team.score}</span>
              </div>
            );
          })}
        </div>
      </div>
    </header>
  );
}

function ActionBar({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-paper px-3 pt-3">
      <div className="mx-auto flex max-w-xl flex-col gap-2">
        {hint && <div className="text-center text-sm font-semibold text-muted">{hint}</div>}
        <div className="flex gap-2 [&>*]:flex-1">{children}</div>
      </div>
    </div>
  );
}

function RoomInfo({ s, open }: { s: GameState; open: boolean }) {
  const origin = useSyncExternalStore(noopSubscribe, () => location.origin, () => "");
  const displayUrl = `${origin}/display/${s.roomId}`;
  const [copied, setCopied] = useState(false);
  return (
    <details className="card" open={open}>
      <summary className="cursor-pointer font-display font-black">Room and board link</summary>
      <div className="mt-3 flex flex-col gap-2">
        <label className="label !mb-0" htmlFor="board-link">
          Board link: open it on the laptop
        </label>
        <div className="flex gap-2">
          <input id="board-link" readOnly value={displayUrl} className="input text-sm" onFocus={(e) => e.target.select()} />
          <button
            type="button"
            className="btn-secondary shrink-0"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(displayUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              } catch {
                /* clipboard blocked on http; the field is selectable */
              }
            }}
          >
            {copied ? "✓ Copied" : "Copy"}
          </button>
        </div>
        <p className="text-sm text-muted">
          Join code <strong className="text-ink">{s.code}</strong> · Pack: {s.pack.name}
          {s.pack.practice ? " (practice counts)" : ""}
        </p>
      </div>
    </details>
  );
}

function RecoveryNotice({ roomId }: { roomId: string }) {
  const [dismissed, setDismissed] = useState(false);
  const code = useSyncExternalStore(
    noopSubscribe,
    () => {
      try {
        return sessionStorage.getItem(`recovery:${roomId}`);
      } catch {
        return null;
      }
    },
    () => null,
  );
  if (!code || dismissed) return null;
  return (
    <div className="rounded-2xl border-2 border-gold-edge bg-gold p-4 text-ink">
      <p className="text-sm">
        <strong>Recovery code:</strong> <span className="font-display text-xl font-black tracking-widest">{code}</span>
      </p>
      <p className="mt-1 text-sm">Write it down. With the room code it lets another phone take over if this one dies. It is shown only now.</p>
      <button
        className="btn-secondary mt-2"
        onClick={() => {
          try {
            sessionStorage.removeItem(`recovery:${roomId}`);
          } catch {
            /* ignore */
          }
          setDismissed(true);
        }}
      >
        I saved it
      </button>
    </div>
  );
}

// ---------- shared pieces ----------

function QuestionCard({ label, text, children }: { label: string; text: string; children?: React.ReactNode }) {
  return (
    <section className="card flex flex-col gap-3">
      <div>
        <div className="label">{label}</div>
        <p className="font-display text-2xl leading-snug font-black">{text}</p>
      </div>
      {children}
    </section>
  );
}

/** Ranked private answer list. Each row shows the answer, base points, and reveal state. */
function AnswerKey({ q, revealed, onPick, verb }: { q: Question; revealed: string[]; onPick?: (id: string) => void; verb?: string }) {
  return (
    <ol className="flex flex-col gap-2" aria-label="Answer key">
      {q.answers.map((a, i) => {
        const shown = revealed.includes(a.id);
        const actionable = !!onPick && !shown;
        return (
          <li key={a.id}>
            <button
              type="button"
              disabled={!actionable}
              onClick={() => onPick?.(a.id)}
              className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-3 py-2 text-left transition-transform active:translate-y-0.5 disabled:active:translate-y-0 ${
                shown ? "border-line bg-canvas text-muted" : actionable ? "border-royal bg-paper" : "border-line bg-paper"
              }`}
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display font-black ${shown ? "bg-line text-muted" : "bg-royal text-white"}`}>{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className={`block font-semibold break-words ${shown ? "line-through decoration-2" : "text-ink"}`}>{a.label}</span>
                {a.aliases.length > 0 && <span className="block text-sm text-muted">also: {a.aliases.join(", ")}</span>}
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-display text-lg leading-none font-black tabular">{a.points}</span>
                <span className="block text-xs text-muted">base pts</span>
              </span>
              <span className={`w-16 shrink-0 rounded-lg px-1.5 py-1 text-center text-xs font-bold ${shown ? "bg-line text-muted" : actionable ? "bg-royal text-white" : "bg-canvas text-muted"}`}>
                {shown ? "On board" : actionable ? verb : "Hidden"}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function teamName(s: GameState, t: TeamId | null | undefined) {
  return t ? s.teams[t].name : "";
}

function TeamChip({ s, team }: { s: GameState; team: TeamId }) {
  return <span className={`inline-block rounded-lg px-2 py-0.5 font-bold ${TEAM_FILL[team]}`}>{teamName(s, team)}</span>;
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
      return <FinalPanel s={s} />;
  }
}

function LobbyPanel({ s, run }: { s: GameState; run: Run }) {
  const ready = s.teams.A.claimed && s.teams.B.claimed;
  return (
    <section className="card flex flex-col gap-3">
      <h2 className="font-display text-2xl font-black">Get the room ready</h2>
      <ol className="list-decimal space-y-1 pl-5 text-muted">
        <li>Open the board on the laptop (button below, or the board link) and press Fullscreen.</li>
        <li>Each team scans the QR code on the board with one phone and types its team name.</li>
        <li>Start when both phones show as connected.</li>
      </ol>
      <a href={`/display/${s.roomId}`} target="_blank" rel="noopener" className="btn-gold">
        Open board (shows the QR code) ↗
      </a>
      <ActionBar hint={ready ? undefined : "Waiting for both teams to join…"}>
        <button type="button" className="btn-primary text-lg" disabled={!ready} onClick={() => run({ type: "start" })}>
          Start round 1
        </button>
      </ActionBar>
    </section>
  );
}

function BuzzerStatus({ s, run, fo }: { s: GameState; run: Run; fo: FaceoffState }) {
  if (fo.first) return null;
  return (
    <div className="flex flex-col gap-2 rounded-xl border-2 border-line bg-canvas p-3">
      <p className="font-semibold" role="status">
        {fo.buzzed ? (
          <>
            <TeamChip s={s} team={fo.buzzed} /> buzzed first.
          </>
        ) : fo.open ? (
          <span className="text-success">● Buzzers open. Waiting for a buzz…</span>
        ) : fo.resets > 0 ? (
          "Both missed. Rotate representatives, then reopen the buzzers."
        ) : (
          "Read the question aloud, then open the buzzers."
        )}
      </p>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-royal">Phone trouble? Give the buzz manually</summary>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["A", "B"] as const).map((t) => (
            <button key={t} type="button" className="btn-secondary" disabled={!!fo.buzzed} onClick={() => run({ type: "forceBuzz", team: t })}>
              <span className={`h-4 w-4 rounded ${TEAM_SWATCH[t]}`} /> {teamName(s, t)}
            </button>
          ))}
        </div>
        {fo.buzzed && (
          <button type="button" className="btn-secondary mt-2 w-full" onClick={() => run({ type: "openBuzzers" })}>
            Void this buzz and reopen
          </button>
        )}
      </details>
    </div>
  );
}

function FaceoffPanel({ s, run }: { s: GameState; run: Run }) {
  const r = s.round!;
  const q = s.pack.main[r.index];
  const fo = r.faceoff;
  const answering = faceoffAnswering(fo);
  const downLine = RULES.faceoffAlternateOnDoubleMiss && fo.resets > 0 && fo.buzzed !== null;
  const firstRank = fo.first?.answerId ? q.answers.findIndex((a) => a.id === fo.first!.answerId) + 1 : null;
  return (
    <>
      <QuestionCard label="Read aloud" text={q.prompt}>
        {downLine ? (
          !fo.first && (
            <p className="rounded-xl border-2 border-line bg-canvas p-3 font-semibold" role="status">
              Both missed. Go down the line: take one answer from the next player on each team, alternating, until someone finds an
              answer on the board.{" "}
              {RULES.faceoffDownLineFirstAnswerWins ? "That team wins the face-off." : "The other side then gets one chance to beat it."}
            </p>
          )
        ) : (
          <BuzzerStatus s={s} run={run} fo={fo} />
        )}
        {answering && (
          <p className="font-semibold">
            Tap the answer <TeamChip s={s} team={answering} /> gave
            {fo.first && <span className="text-muted"> (to win they must beat {firstRank ? `No. ${firstRank}` : "a miss"})</span>}.
          </p>
        )}
      </QuestionCard>
      <AnswerKey q={q} revealed={r.revealed} onPick={answering ? (id) => run({ type: "faceoffJudge", answerId: id }) : undefined} verb="Match" />
      <ActionBar>
        {answering ? (
          <button type="button" className="btn-danger text-lg" onClick={() => run({ type: "faceoffJudge", answerId: null })}>
            ✕ Not on the board
          </button>
        ) : (
          <button type="button" className={fo.open ? "btn-secondary" : "btn-primary text-lg"} onClick={() => run({ type: "openBuzzers" })}>
            {fo.open ? "Reopen buzzers (new window)" : "Open buzzers"}
          </button>
        )}
      </ActionBar>
    </>
  );
}

function PlayOrPassPanel({ s, run }: { s: GameState; run: Run }) {
  const r = s.round!;
  const w = r.faceoffWinner!;
  return (
    <>
      <section className="card">
        <p className="text-xl">
          <TeamChip s={s} team={w} /> won the face-off. Ask: play or pass?
        </p>
      </section>
      <AnswerKey q={s.pack.main[r.index]} revealed={r.revealed} />
      <ActionBar>
        <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "playOrPass", choice: "play" })}>
          Play
        </button>
        <button type="button" className="btn-gold text-lg" onClick={() => run({ type: "playOrPass", choice: "pass" })}>
          Pass
        </button>
      </ActionBar>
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
      <QuestionCard label="Question" text={q.prompt}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {steal ? (
            <p className="font-semibold">
              <TeamChip s={s} team={stealer} /> get one guess to steal.
            </p>
          ) : (
            <p className="font-semibold">
              <TeamChip s={s} team={r.control!} /> playing
            </p>
          )}
          <span className="text-sm font-semibold">
            Pot <span className="font-display text-lg font-black tabular">{base * r.multiplier}</span>
            <span className="text-muted">
              {" "}
              ({base} × {r.multiplier})
            </span>
          </span>
        </div>
        <p className="text-sm font-semibold" role="status">
          <span className="text-strike">{"✕".repeat(Math.min(r.strikes, 3))}</span> {Math.min(r.strikes, 3)} of 3 strikes
        </p>
      </QuestionCard>
      <AnswerKey
        q={q}
        revealed={r.revealed}
        onPick={(id) => run(steal ? { type: "stealJudge", answerId: id } : { type: "reveal", answerId: id })}
        verb={steal ? "Steal" : "Reveal"}
      />
      <ActionBar>
        {steal ? (
          <button type="button" className="btn-danger text-lg" onClick={() => run({ type: "stealJudge", answerId: null })}>
            ✕ Steal fails
          </button>
        ) : (
          <button type="button" className="btn-danger text-lg" onClick={() => run({ type: "strike" })}>
            ✕ Strike {r.strikes + 1}
          </button>
        )}
      </ActionBar>
    </>
  );
}

function RoundResultPanel({ s, run }: { s: GameState; run: Run }) {
  const r = s.round!;
  const q = s.pack.main[r.index];
  const hidden = q.answers.filter((a) => !r.revealed.includes(a.id)).length;
  const nextLabel = s.winner ? "Go to Fast Money" : r.index + 1 < RULES.multipliers.length ? `Start round ${r.index + 2}` : "Start Sudden Death";
  return (
    <>
      <section className="card flex flex-col gap-2">
        <p className="text-xl">
          <TeamChip s={s} team={r.awardedTo!} /> win <strong className="tabular">{r.awardedPoints}</strong> points{r.steal?.answerId ? " with a steal!" : "."}
        </p>
        {s.winner && (
          <p className="rounded-xl border-2 border-success p-3 font-semibold text-success">
            ✓ {teamName(s, s.winner)} reached {RULES.target}. They play Fast Money.
          </p>
        )}
        {hidden > 0 && <p className="text-sm text-muted">Optional: show the rest of the board for the room. No points.</p>}
      </section>
      {hidden > 0 && <AnswerKey q={q} revealed={r.revealed} onPick={(id) => run({ type: "revealRemaining", answerId: id })} verb="Show" />}
      <ActionBar>
        {hidden > 0 && (
          <button type="button" className="btn-secondary" onClick={() => run({ type: "revealRemaining" })}>
            Show all
          </button>
        )}
        <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "next" })}>
          {nextLabel}
        </button>
      </ActionBar>
    </>
  );
}

function SuddenDeathPanel({ s, run }: { s: GameState; run: Run }) {
  const sd = s.suddenDeath!;
  const q = s.pack.suddenDeath[sd.questionIndex];
  const fo = sd.faceoff;
  const answering = faceoffAnswering(fo);
  const top = q.answers[0];
  return (
    <>
      <div className="rounded-xl bg-gold px-3 py-2 text-center font-display font-black text-ink">
        Sudden Death · reserve {sd.questionIndex + 1} of {s.pack.suddenDeath.length}
      </div>
      <QuestionCard label="Read aloud" text={q.prompt}>
        <div className="rounded-xl border-2 border-royal p-3">
          <div className="label">Only the No. 1 answer counts</div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">{top.label}</span>
            <span className="font-display text-lg font-black tabular">{top.points}</span>
          </div>
          {top.aliases.length > 0 && <div className="text-sm text-muted">also: {top.aliases.join(", ")}</div>}
        </div>
        {!sd.winner && !sd.exhausted && <BuzzerStatus s={s} run={run} fo={fo} />}
        {answering && !sd.winner && !sd.exhausted && (
          <p className="font-semibold">
            Judge <TeamChip s={s} team={answering} />.
          </p>
        )}
        {sd.winner && (
          <p className="text-xl">
            <TeamChip s={s} team={sd.winner} /> win{sd.awardedPoints ? ` (+${sd.awardedPoints})` : ""}!
          </p>
        )}
        {sd.exhausted && !sd.winner && <p className="text-muted">Every reserve question was missed. Declare the winner, for example the higher score.</p>}
      </QuestionCard>
      <ActionBar>
        {sd.winner ? (
          <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "next" })}>
            Go to Fast Money
          </button>
        ) : sd.exhausted ? (
          (["A", "B"] as const).map((t) => (
            <button key={t} type="button" className={t === "A" ? "btn-primary" : "btn-gold"} onClick={() => run({ type: "sdDeclare", team: t })}>
              {teamName(s, t)} win
            </button>
          ))
        ) : answering ? (
          <>
            <button type="button" className="btn-danger text-lg" onClick={() => run({ type: "sdJudge", hit: false })}>
              ✕ Miss
            </button>
            <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "sdJudge", hit: true })}>
              ✓ No. 1
            </button>
          </>
        ) : (
          <button type="button" className={fo.open ? "btn-secondary" : "btn-primary text-lg"} onClick={() => run({ type: "openBuzzers" })}>
            {fo.open ? "Reopen buzzers" : "Open buzzers"}
          </button>
        )}
      </ActionBar>
    </>
  );
}

// ---------- Fast Money ----------

function FmSetupPanel({ s, run }: { s: GameState; run: Run }) {
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [away, setAway] = useState(false);
  return (
    <section className="card flex flex-col gap-3">
      <h2 className="font-display text-2xl font-black">
        Fast Money: <TeamChip s={s} team={s.winner!} />
      </h2>
      <p className="text-muted">
        Player 1 gets {RULES.fastMoneySeconds[0]} seconds, player 2 gets {RULES.fastMoneySeconds[1]}. Same five questions. {RULES.fastMoneyTarget}+ combined wins.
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
      <label className="flex min-h-12 items-start gap-3 rounded-xl border-2 border-line p-3">
        <input type="checkbox" className="mt-1 h-5 w-5 accent-royal" checked={away} onChange={(e) => setAway(e.target.checked)} />
        <span>Player 2 is out of hearing range and cannot see the board.</span>
      </label>
      <ActionBar>
        <button
          type="button"
          className="btn-primary text-lg"
          disabled={!p1.trim() || !p2.trim() || !away}
          onClick={() => run({ type: "fmBegin", players: [p1.trim(), p2.trim()], secondPlayerAway: true })}
        >
          Begin player 1
        </button>
      </ActionBar>
    </section>
  );
}

function FmTurnPanel({ s, run, serverNow }: { s: GameState; run: Run; serverNow: () => number }) {
  const fm = s.fastMoney!;
  const turn = fm.turns[fm.turn];
  const running = turn.status === "running";
  const now = useServerClock(running, serverNow);
  const left = running ? secondsLeft(turn.deadline, now) : RULES.fastMoneySeconds[fm.turn];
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
      <section className="card flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="label !mb-0">Player {fm.turn + 1}</div>
          <div className="truncate font-display text-xl font-black">{fm.players[fm.turn]}</div>
        </div>
        <div className={`rounded-xl px-4 py-1 font-display text-4xl font-black tabular ${running && left <= 5 ? "bg-strike text-white" : "bg-canvas"}`} role="timer">
          {left}s
        </div>
      </section>

      {turn.status === "ready" ? (
        <QuestionCard label="Question 1: read it, then start the clock" text={s.pack.fastMoney[0].prompt}>
          {fm.turn === 1 && <p className="text-muted">Player 1&apos;s answers are hidden on the board.</p>}
        </QuestionCard>
      ) : (
        <QuestionCard label={`Question ${qi + 1} of 5${turn.passed[qi] ? " · passed earlier" : ""}`} text={q.prompt}>
          {p1 && p1.text && (
            <p className="rounded-xl border-2 border-gold-edge bg-gold px-3 py-2 text-sm">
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
              <button key={a.id} type="button" className="btn-secondary !min-h-11 text-sm" onClick={() => capture(a.id)}>
                {a.label} <span className="tabular text-muted">{a.points}</span>
              </button>
            ))}
          </div>
        </QuestionCard>
      )}

      <ol className="card flex flex-col gap-1 !p-2 text-sm">
        {turn.responses.map((r, i) => (
          <li key={i} className={`flex min-h-10 items-center gap-3 rounded-lg px-3 ${i === qi && running ? "bg-sky-tint font-semibold" : ""}`}>
            <span className="w-6 text-muted">Q{i + 1}</span>
            <span className="flex-1">{r ? r.text : turn.passed[i] ? <em className="text-muted">passed</em> : ""}</span>
          </li>
        ))}
      </ol>

      <ActionBar hint={turn.duplicateCues > 0 ? `Duplicate cues this turn: ${turn.duplicateCues}` : undefined}>
        {turn.status === "ready" ? (
          <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "fmStartClock" })}>
            ▶ Start {RULES.fastMoneySeconds[fm.turn]}s clock
          </button>
        ) : (
          <>
            <button type="button" className="btn-secondary" onClick={() => run({ type: "fmEndTurn" })}>
              End turn
            </button>
            <button type="button" className="btn-gold" onClick={() => run({ type: "fmPass", question: qi })}>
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
    </>
  );
}

function fmTotal(turn: { responses: ({ points: number } | null)[] }) {
  return turn.responses.reduce((n, r) => n + (r?.points ?? 0), 0);
}

function FmJudgePanel({ s, run }: { s: GameState; run: Run }) {
  const fm = s.fastMoney!;
  const turn = fm.turns[fm.turn];
  const chip = (on: boolean, tone: "royal" | "strike") =>
    `rounded-lg border-2 px-3 min-h-11 text-sm font-semibold ${on ? (tone === "royal" ? "border-royal bg-royal text-white" : "border-strike bg-strike text-white") : "border-line bg-paper"}`;
  return (
    <>
      <section className="card">
        <h2 className="font-display text-xl font-black">Score {fm.players[fm.turn]}&apos;s answers</h2>
        <p className="text-sm text-muted">Match each response to a survey entry. Unanswered prompts score 0. Raw counts, no multiplier.</p>
      </section>
      {turn.responses.map((r, qi) => {
        const q = s.pack.fastMoney[qi];
        if (!r) return null;
        return (
          <section key={qi} className="card flex flex-col gap-2">
            <div className="flex justify-between gap-2 text-sm text-muted">
              <span>
                Q{qi + 1}. {q.prompt}
              </span>
              <span className="font-display text-lg font-black text-ink tabular">{r.points}</span>
            </div>
            <div className="text-lg font-semibold">{r.text || <em className="text-muted">No answer (0)</em>}</div>
            {r.text && (
              <div className="flex flex-wrap gap-2">
                {q.answers.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => run({ type: "fmJudge", question: qi, judgement: "match", answerId: a.id })}
                    className={chip(r.judgement === "match" && r.answerId === a.id, "royal")}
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
      <ActionBar hint={<>Turn total <span className="tabular">{fmTotal(turn)}</span></>}>
        <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "fmConfirmJudging" })}>
          Lock scores and reveal
        </button>
      </ActionBar>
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
      <section className="card flex flex-col gap-2">
        <h2 className="font-display text-xl font-black">Reveal {fm.players[fm.turn]}&apos;s answers</h2>
        <ol className="flex flex-col gap-1">
          {turn.responses.map((r, i) => (
            <li key={i} className="flex min-h-10 items-center justify-between rounded-lg bg-canvas px-3">
              <span className={r!.revealStep >= 1 ? "font-semibold" : "text-muted"}>
                {r!.text || "(no answer)"} {r!.revealStep === 0 && <span className="text-xs">· hidden</span>}
              </span>
              <span className={`font-display font-black tabular ${r!.revealStep === 2 ? "" : "text-muted"}`}>{r!.points}</span>
            </li>
          ))}
        </ol>
        <p className="text-right font-semibold">
          On the board: <span className="font-display text-xl font-black tabular">{combined}</span> of {RULES.fastMoneyTarget}
          {fm.won ? <span className="text-success"> ✓ Won</span> : ""}
        </p>
        {done && fm.turn === 0 && fm.p1Hidden && (
          <label className="flex min-h-12 items-start gap-3 rounded-xl border-2 border-line p-3">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-royal" checked={back} onChange={(e) => setBack(e.target.checked)} />
            <span>Player 2 is back and player 1&apos;s answers are hidden.</span>
          </label>
        )}
      </section>
      <ActionBar>
        {!done ? (
          <button type="button" className="btn-primary text-lg" onClick={() => run({ type: "fmRevealNext" })}>
            Reveal next
          </button>
        ) : fm.turn === 0 && !fm.p1Hidden ? (
          <button type="button" className="btn-gold text-lg" onClick={() => run({ type: "fmHideFirst" })}>
            Hide player 1&apos;s answers
          </button>
        ) : (
          <button type="button" className="btn-primary text-lg" disabled={!back} onClick={() => run({ type: "fmStartSecond", secondPlayerBack: true })}>
            Begin player 2
          </button>
        )}
      </ActionBar>
    </>
  );
}

function FinalPanel({ s }: { s: GameState }) {
  const fm = s.fastMoney;
  const total = fm ? fmTotal(fm.turns[0]) + fmTotal(fm.turns[1]) : 0;
  return (
    <section className="card flex flex-col gap-3">
      <h2 className="font-display text-2xl font-black">Game over</h2>
      {s.endedEarly && <p className="text-muted">You ended the game early. The scores below are final.</p>}
      {s.endedEarly && (
        <p className="text-lg">
          {s.teams.A.score === s.teams.B.score ? (
            <>Tied at <strong className="tabular">{s.teams.A.score}</strong>.</>
          ) : (
            <>
              <TeamChip s={s} team={s.teams.A.score > s.teams.B.score ? "A" : "B"} />{" "}
              {s.winner ? "finished" : "were leading"} with{" "}
              <strong className="tabular">{Math.max(s.teams.A.score, s.teams.B.score)}</strong> to{" "}
              <strong className="tabular">{Math.min(s.teams.A.score, s.teams.B.score)}</strong>.
            </>
          )}
        </p>
      )}
      {s.winner && (
        <p className="text-lg">
          <TeamChip s={s} team={s.winner} /> won the main game.
        </p>
      )}
      {fm && (
        <p className="text-lg">
          Fast Money <strong className="tabular">{total}</strong> of {RULES.fastMoneyTarget}:{" "}
          {fm.won ? <span className="font-semibold text-success">✓ bonus won{s.prize ? `: ${s.prize}` : ""}</span> : "short of the target."}
        </p>
      )}
      <Link href="/host" className="btn-secondary">
        Moderator home
      </Link>
    </section>
  );
}

// ---------- tools ----------

function Tools({
  s,
  run,
  release,
  setError,
}: {
  s: GameState;
  run: Run;
  release: (t: TeamId) => Promise<{ ok: boolean; error?: string }>;
  setError: (e: string | null) => void;
}) {
  const [delta, setDelta] = useState<Record<TeamId, string>>({ A: "", B: "" });
  const [names, setNames] = useState<Record<TeamId, string>>({ A: "", B: "" });
  const [confirm, confirmDialog] = useConfirm();
  return (
    <details className="card">
      {confirmDialog}
      <summary className="cursor-pointer font-display font-black">Moderator tools</summary>
      <div className="mt-4 flex flex-col gap-5">
        {s.stage !== "final" && (
          <div>
            <div className="label">End the game</div>
            <p className="mb-2 text-sm text-muted">
              Stops play now and shows the current scores as final on the board and both phones. This can&apos;t be undone.
            </p>
            <button
              type="button"
              className="btn-danger w-full"
              onClick={async () => {
                const ok = await confirm({
                  title: "End the game now?",
                  body: "The current scores become final on the board and both phones. Play can't resume.",
                  confirmLabel: "End game",
                  cancelLabel: "Keep playing",
                });
                if (ok) void run({ type: "endGame" });
              }}
            >
              End game
            </button>
          </div>
        )}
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
                <span className={`h-8 w-2 shrink-0 rounded-full ${TEAM_SWATCH[t]}`} />
                <input
                  className="input"
                  aria-label={`New name for ${teamName(s, t)}`}
                  placeholder={teamName(s, t)}
                  maxLength={30}
                  value={names[t]}
                  onChange={(e) => setNames({ ...names, [t]: e.target.value })}
                />
                <button className="btn-secondary shrink-0" disabled={!names[t].trim()}>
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
              <span className={`h-8 w-2 shrink-0 rounded-full ${TEAM_SWATCH[t]}`} />
              <span className="w-24 truncate font-semibold">{teamName(s, t)}</span>
              <input
                className="input"
                inputMode="numeric"
                aria-label={`Points to add for ${teamName(s, t)}`}
                placeholder="+10 or -10"
                value={delta[t]}
                onChange={(e) => setDelta({ ...delta, [t]: e.target.value })}
              />
              <button className="btn-secondary shrink-0">Apply</button>
            </form>
          ))}
        </div>
        <div>
          <div className="label">Lost a team phone?</div>
          <p className="mb-2 text-sm text-muted">Releasing a slot signs that phone out. Any phone can then rejoin the team from the QR code.</p>
          <div className="grid grid-cols-2 gap-2">
            {(["A", "B"] as const).map((t) => (
              <button
                key={t}
                type="button"
                className="btn-secondary text-sm"
                disabled={!s.teams[t].claimed}
                onClick={async () => {
                  const ok = await confirm({
                    title: `Release ${teamName(s, t)}'s phone?`,
                    body: "That phone stops being the team buzzer. Another phone can then join for this team with the room code.",
                    confirmLabel: "Release",
                  });
                  if (!ok) return;
                  const ack = await release(t);
                  setError(ack.ok ? null : (ack.error ?? "Could not release."));
                }}
              >
                Release {teamName(s, t)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="label">Game log</div>
          <ol className="max-h-56 overflow-auto rounded-xl bg-canvas p-3 text-sm text-muted">
            {[...s.log].reverse().map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ol>
        </div>
        <p className="text-sm text-muted">
          Rules: boards {RULES.multipliers.join("×, ")}×, first to {RULES.target} once a round is awarded. Sudden Death awards No. 1 ×{RULES.suddenDeathMultiplier}. Fast Money{" "}
          {RULES.fastMoneySeconds.join("/")}s, {RULES.fastMoneyTarget}+ wins.
        </p>
      </div>
    </details>
  );
}
