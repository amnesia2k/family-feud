"use client";

import { TEAM_FILL } from "@/components/board.tsx";
import type { TeamId } from "@/shared/types.ts";
import type { TeamView } from "@/shared/views.ts";

type Look = { label: string; cap: string; edge: string; status: string; disabled: boolean; pressed?: boolean };

/** Works out the buzzer's explicit state. "You buzzed first" only appears once the server confirms it. */
export function buzzerLook(view: TeamView, team: TeamId, online: boolean, pending: boolean): Look {
  const buzzer = view.stage === "faceoff" ? view.round?.buzzer : view.stage === "suddenDeath" ? view.suddenDeath?.buzzer : null;
  const teamCap = team === "A" ? "bg-royal text-white" : "bg-gold text-ink";
  const teamEdge = team === "A" ? "var(--color-royal-edge)" : "var(--color-gold-edge)";
  const idle = { cap: "bg-line text-muted", edge: "#b4bdcf", disabled: true };

  if (!online) return { ...idle, label: "Reconnecting", status: "Reconnecting to the game…" };
  if (pending) return { label: "Buzz sent", cap: teamCap, edge: teamEdge, status: "Waiting for the server to confirm…", disabled: true, pressed: true };
  if (buzzer?.buzzed === team) return { label: "You buzzed first", cap: "bg-success text-white", edge: "#0c3f2b", status: "Answer out loud.", disabled: true };
  if (buzzer?.buzzed) {
    return { ...idle, label: "Other team buzzed first", status: `${view.teams[buzzer.buzzed].name} buzzed first.` };
  }
  if (buzzer?.open && view.canBuzz) return { label: "Buzz now", cap: teamCap, edge: teamEdge, status: "Tap as soon as you know it!", disabled: false };
  if (view.stage === "faceoff" || (view.stage === "suddenDeath" && !view.suddenDeath?.winner)) {
    return { ...idle, label: "Waiting for face-off", status: "Send your player up. Buzzers open soon." };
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
  const me = view.teams[team];
  const look = buzzerLook(view, team, online, pending);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-canvas select-none [container-type:inline-size]">
      <header className={`flex items-start justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4 ${TEAM_FILL[team]}`}>
        <div className="min-w-0">
          <div className="line-clamp-2 font-display text-2xl leading-tight font-black break-words">{me.name}</div>
          <div className="text-sm font-semibold opacity-85">Game {view.code}</div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs font-semibold opacity-85">Score</div>
          <div className="font-display text-4xl leading-none font-black tabular">{me.score}</div>
        </div>
      </header>

      <p className="flex min-h-14 items-center justify-center gap-2 border-b-2 border-line bg-paper px-4 text-center font-semibold" role="status" aria-live="polite">
        {!online && <span className="text-strike">↻</span>}
        {look.status}
      </p>

      <div className="flex flex-1 flex-col items-center justify-end gap-4 px-6 pt-6 pb-8">
        {/* Same footprint in every state; only color and label change. */}
        <button
          type="button"
          onPointerDown={look.disabled ? undefined : onBuzz}
          onKeyDown={(e) => {
            if (!look.disabled && (e.key === "Enter" || e.key === " ")) onBuzz?.();
          }}
          disabled={look.disabled}
          aria-label={look.label}
          className={`flex aspect-square w-[min(78cqw,20rem)] items-center justify-center rounded-full p-6 font-display text-[clamp(1.6rem,9cqw,2.75rem)] leading-tight font-black transition-transform disabled:cursor-default ${look.cap}`}
          style={{
            touchAction: "manipulation",
            boxShadow: `0 ${look.pressed ? 4 : 10}px 0 ${look.edge}`,
            transform: look.pressed ? "translateY(6px)" : undefined,
          }}
        >
          {look.label}
        </button>
        {notice && <p className="text-center text-sm font-semibold text-strike">{notice}</p>}
      </div>

      <footer className="safe-bottom grid grid-cols-2 gap-3 px-4 pt-2">
        {(["A", "B"] as const).map((t) => (
          <div key={t} className="flex items-center gap-2 rounded-xl border-2 border-line bg-paper p-2">
            <span className={`h-8 w-2 shrink-0 rounded-full ${t === "A" ? "bg-royal" : "bg-gold"}`} />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{view.teams[t].name}</div>
              <div className="font-display text-xl leading-none font-black tabular">{view.teams[t].score}</div>
            </div>
          </div>
        ))}
      </footer>
    </main>
  );
}

function stageHint(view: TeamView, team: TeamId): string {
  const r = view.round;
  switch (view.stage) {
    case "lobby":
      return "You're in! Waiting for the moderator to start.";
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
    case "final":
      if (view.winner === team) return "You won! 🎉";
      return view.endedEarly && !view.winner ? "The moderator ended the game. Thanks for playing!" : "Thanks for playing!";
    default:
      return "Waiting…";
  }
}
