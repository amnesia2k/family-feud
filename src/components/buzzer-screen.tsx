"use client";

import Link from "next/link";
import { TEAM_TEXT, TEAM_TINT, teamNumber } from "@/components/board.tsx";
import { finalLeader } from "@/components/display-stage.tsx";
import type { TeamId } from "@/shared/types.ts";
import type { PublicTile, TeamView } from "@/shared/views.ts";

type Look = { label: string; cap: string; status: string; disabled: boolean; pressed?: boolean };

/** Works out the buzzer's explicit state. "You buzzed first" only appears once the server confirms it. */
export function buzzerLook(view: TeamView, team: TeamId, online: boolean, pending: boolean): Look {
  const buzzer = view.stage === "faceoff" ? view.round?.buzzer : view.stage === "suddenDeath" ? view.suddenDeath?.buzzer : null;
  const live = "bg-royal text-white shadow-[0_12px_30px_#0055ff55]";
  const idle = { cap: "bg-line text-muted", disabled: true };

  if (!online) return { ...idle, label: "Reconnecting", status: "Reconnecting to the game…" };
  if (pending) return { label: "Buzz sent", cap: live, status: "Waiting for the server to confirm…", disabled: true, pressed: true };
  if (buzzer?.buzzed === team) return { label: "You buzzed first!", cap: "bg-success text-white shadow-[0_12px_30px_#16664655]", status: "Answer out loud.", disabled: true };
  if (buzzer?.buzzed) return { ...idle, label: "Too late", status: `${view.teams[buzzer.buzzed].name} buzzed in first!` };
  if (buzzer?.open && view.canBuzz) return { label: "BUZZ IN!", cap: live, status: "Tap as soon as you know it!", disabled: false };
  if (view.stage === "faceoff" || (view.stage === "suddenDeath" && !view.suddenDeath?.winner)) {
    return { ...idle, label: "Get ready", status: "Send your player up. Buzzers open soon." };
  }
  return { ...idle, label: "Wait", status: stageHint(view, team) };
}

export function BuzzerScreen({
  view,
  team,
  online,
  pending,
  notice,
  onBuzz,
}: {
  view: TeamView;
  team: TeamId;
  online: boolean;
  pending: boolean;
  notice?: string | null;
  onBuzz?: () => void;
}) {
  if (view.stage === "final") return <ResultScreen view={view} team={team} />;

  const look = buzzerLook(view, team, online, pending);
  const r = view.round;
  const sd = view.suddenDeath;
  // During a face-off the phone is just the buzzer: the question stays with the
  // moderator (and the TV) so nobody reads ahead and buzzes early.
  const faceoffLive = view.stage === "faceoff" || (view.stage === "suddenDeath" && !sd?.winner);
  const prompt = r?.prompt ?? sd?.prompt ?? null;
  const tiles: PublicTile[] | null = faceoffLive ? null : r ? r.tiles : sd?.top ? [{ rank: 1, revealed: true, ...sd.top }] : null;
  const showBuzzer = view.stage === "faceoff" || view.stage === "suddenDeath";

  return (
    <main className="game-bg flex min-h-dvh w-full flex-col select-none [container-type:inline-size]">
      <PhoneHeader view={view} team={team} />

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-3 py-4">
        {!online && (
          <p className="alert-error" role="status">
            ↻ Reconnecting to the game…
          </p>
        )}

        {tiles && (
          <section className="phone-card flex flex-col gap-3">
            <h2 className="text-center font-display text-2xl leading-tight font-bold">{prompt}</h2>
            <ol className="flex flex-col gap-2">
              {tiles.map((t) => (
                <li
                  key={t.rank}
                  className={`flex min-h-14 items-center gap-3 rounded-[12px] border-2 px-4 ${t.revealed ? "border-royal bg-royal text-white" : "border-line bg-canvas text-muted"}`}
                >
                  <span className="font-mono font-bold">{t.rank}</span>
                  <span className={`min-w-0 flex-1 font-semibold break-words ${t.revealed ? "" : "font-mono"}`}>{t.revealed ? t.label : "???"}</span>
                  {t.revealed && <span className="shrink-0 rounded-full border-2 border-white/70 px-2.5 py-0.5 font-display text-sm font-bold tabular">{t.points} pts</span>}
                </li>
              ))}
            </ol>
          </section>
        )}

        {faceoffLive && (
          <section className="phone-card text-center">
            <h2 className="font-display text-2xl leading-tight font-bold text-muted italic">Listen to the host…</h2>
            <p className="mt-1 text-sm text-muted">{sd?.exhausted ? "The next Sudden Death question is coming up." : "Buzz in as soon as you know the answer."}</p>
          </section>
        )}

        {view.stage === "lobby" && (
          <section className="phone-card text-center">
            <h2 className="font-display text-2xl leading-tight font-bold text-muted italic">Listen to the host…</h2>
            <p className="mt-1 text-sm text-muted">Questions show on the TV board. Your phone is the buzzer.</p>
          </section>
        )}

        <div className="flex flex-col items-center gap-3 py-2">
          {showBuzzer ? (
            <button
              type="button"
              onPointerDown={look.disabled ? undefined : onBuzz}
              onKeyDown={(e) => {
                if (!look.disabled && (e.key === "Enter" || e.key === " ")) onBuzz?.();
              }}
              disabled={look.disabled}
              aria-label={look.label}
              className={`flex aspect-square w-[min(50cqw,13rem)] items-center justify-center rounded-full p-5 text-center font-display text-[clamp(1.5rem,8cqw,2.3rem)] leading-tight font-bold transition-transform disabled:cursor-default ${look.cap}`}
              style={{ touchAction: "manipulation", transform: look.pressed ? "scale(0.94)" : undefined }}
            >
              {look.label}
            </button>
          ) : (
            <div className="flex aspect-square w-[min(40cqw,10rem)] items-center justify-center rounded-full border-2 border-line bg-paper/70 p-4 text-center font-display text-lg leading-tight font-bold text-muted">
              {view.stage === "lobby" ? "Waiting for the host to start" : "Watch the board"}
            </div>
          )}
          <p className="text-center text-sm font-medium text-muted" role="status" aria-live="polite">
            {look.status}
          </p>
          {notice && <p className="text-center text-sm font-semibold text-strike">{notice}</p>}
        </div>

        {(["A", "B"] as const).map((t) => (
          <section key={t} className="phone-card">
            <h3 className={`font-display text-2xl font-bold ${TEAM_TEXT[t]}`}>{view.teams[t].named === false ? `Team ${teamNumber(t)}` : view.teams[t].name}</h3>
            <div className={`mt-3 flex items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 ${TEAM_TINT[t]}`}>
              <span className="flex items-center gap-2 font-medium">
                {view.teams[t].claimed ? (view.teams[t].connected ? "Phone connected" : "Reconnecting…") : "Waiting to join"}
                {t === team && <span className="rounded-full border border-line bg-paper px-2 py-0.5 text-xs font-bold">You</span>}
              </span>
              <span className="font-display text-xl font-bold tabular">{view.teams[t].score}</span>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}

function PhoneHeader({ view, team }: { view: TeamView; team: TeamId }) {
  const r = view.round;
  const round = r ? `Round ${r.index + 1}/${view.rounds}` : view.suddenDeath ? "Sudden Death" : view.fastMoney || view.stage === "fmSetup" ? "Fast Money" : null;
  const phase = phaseOf(view);
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-paper/95 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur">
      <div className="mx-auto flex max-w-md items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-display text-lg leading-tight font-bold">{view.title}</div>
          <div className="text-xs text-muted">
            Room <span className="font-semibold text-ink">{view.code}</span>
            {round && (
              <>
                {" "}
                · <span className="font-semibold text-royal">{round}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-center">
          <div>
            <div className="text-[10px] font-bold text-royal">T1</div>
            <div className="font-display text-xl leading-none font-bold text-royal tabular">{view.teams.A.score}</div>
          </div>
          <span className="text-sm text-muted">vs</span>
          <div>
            <div className="text-[10px] font-bold text-gold-edge">T2</div>
            <div className="font-display text-xl leading-none font-bold text-gold-edge tabular">{view.teams.B.score}</div>
          </div>
        </div>
      </div>
      <div className="mx-auto mt-2 flex max-w-md items-center justify-center gap-2">
        <span className={`phase-pill ${phase.tone === "gold" ? "phase-pill-gold" : ""}`}>{phase.label}</span>
        <span className="max-w-[45%] truncate rounded-full bg-gold px-2.5 py-1 text-xs font-bold text-ink">
          {view.teams[team].name} · T{teamNumber(team)}
        </span>
      </div>
    </header>
  );
}

function phaseOf(view: TeamView): { label: string; tone: "blue" | "gold" } {
  switch (view.stage) {
    case "lobby":
      return { label: "Waiting for game to start", tone: "gold" };
    case "faceoff":
      return { label: "Face-off round", tone: "blue" };
    case "playOrPass":
      return { label: "Play or pass", tone: "blue" };
    case "play":
      return { label: `${view.round?.control ? view.teams[view.round.control].name : "Team"} playing`, tone: "blue" };
    case "steal":
      return { label: "Steal!", tone: "gold" };
    case "roundResult":
      return { label: "Round complete", tone: "gold" };
    case "suddenDeath":
      return { label: "Sudden Death", tone: "blue" };
    default:
      return { label: "Fast Money", tone: "gold" };
  }
}

/** Big win / lose / tie screen when the moderator ends the game. */
function ResultScreen({ view, team }: { view: TeamView; team: TeamId }) {
  const leader = finalLeader(view);
  const mine = view.teams[team];
  const theirs = view.teams[team === "A" ? "B" : "A"];
  const outcome = leader === null ? "tie" : leader === team ? "win" : "lose";

  if (outcome === "win") {
    return (
      <main className="result-win relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-10 text-center text-white">
        <Confetti />
        <div className="relative z-10 flex max-w-sm flex-col items-center gap-4">
          <span className="result-trophy text-7xl" aria-hidden>
            🏆
          </span>
          <p className="rounded-full bg-white/15 px-4 py-1 text-sm font-bold tracking-[0.2em] uppercase">Champions</p>
          <h1 className="font-display text-5xl leading-none font-bold">You won the game!</h1>
          <p className="text-lg text-white/90">
            Congratulations, <span className="font-bold text-[#ffd84d]">{mine.name}</span>!
          </p>
          <FinalScore mine={mine} theirs={theirs} light />
          {view.fastMoney?.won && <p className="font-semibold text-[#ffd84d]">And you won Fast Money{view.prize ? `: ${view.prize}` : "!"}</p>}
          <Link href="/join" className="btn-gold mt-2 w-full">
            Play another game
          </Link>
        </div>
      </main>
    );
  }

  if (outcome === "lose") {
    return (
      <main className="result-lose flex min-h-dvh flex-col items-center justify-center px-6 py-10 text-center">
        <div className="flex max-w-sm flex-col items-center gap-4">
          <span className="result-sad text-7xl" aria-hidden>
            😔
          </span>
          <p className="rounded-full bg-ink/10 px-4 py-1 text-sm font-bold tracking-[0.2em] text-muted uppercase">Game over</p>
          <h1 className="font-display text-5xl leading-none font-bold text-ink">So close!</h1>
          <p className="text-lg text-muted">
            <span className="font-bold text-ink">{theirs.name}</span> won this time. Better luck next game, {mine.name}.
          </p>
          <FinalScore mine={mine} theirs={theirs} />
          <Link href="/join" className="btn-secondary mt-2 w-full">
            Play another game
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-page-tint px-6 py-10 text-center">
      <div className="flex max-w-sm flex-col items-center gap-4">
        <span className="text-7xl" aria-hidden>
          🤝
        </span>
        <h1 className="font-display text-5xl leading-none font-bold text-royal">It&apos;s a tie!</h1>
        <p className="text-lg text-muted">Nobody could pull ahead. What a game!</p>
        <FinalScore mine={mine} theirs={theirs} />
        <Link href="/join" className="btn-primary mt-2 w-full">
          Play another game
        </Link>
      </div>
    </main>
  );
}

function FinalScore({ mine, theirs, light = false }: { mine: { name: string; score: number }; theirs: { name: string; score: number }; light?: boolean }) {
  const box = light ? "bg-white/15 text-white" : "border border-line bg-paper text-ink";
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      {[
        { t: mine, label: "You" },
        { t: theirs, label: "Them" },
      ].map(({ t, label }) => (
        <div key={label} className={`rounded-[14px] px-3 py-3 ${box}`}>
          <div className={`text-xs font-bold tracking-wide uppercase ${light ? "text-white/75" : "text-muted"}`}>{label}</div>
          <div className="truncate font-semibold">{t.name}</div>
          <div className="font-display text-4xl leading-none font-bold tabular">{t.score}</div>
        </div>
      ))}
    </div>
  );
}

/** Falling confetti in the brand colors. Purely decorative. */
function Confetti() {
  const colors = ["#ffbf00", "#ffffff", "#ffd84d", "#9dbcff", "#ff8fb1"];
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 12) * 0.25}s`,
            animationDuration: `${3 + (i % 5) * 0.6}s`,
            transform: `rotate(${i * 29}deg)`,
          }}
        />
      ))}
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
