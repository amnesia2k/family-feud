"use client";

import { useState } from "react";
import { TimerRing } from "@/components/ui/timer-ring.tsx";
import { secondsLeft, useServerClock } from "@/features/game/clock.ts";
import { gameRules } from "@/games/survey-says/engine.ts";
import { RULES } from "@/games/survey-says/rules.ts";
import type { GameState } from "@/games/survey-says/types.ts";
import { CARD_CLASS, type Run } from "./console-types.ts";

/** How often the running clock redraws, in ms. */
const TICK_MS = 200;

/** Answer clock on the TV board. The host picks a length, starts it, and resets it. */
export function ClockCard({ s, run, serverNow }: { s: GameState; run: Run; serverNow: () => number }) {
  const clock = s.clock ?? { seconds: gameRules(s).answerClockSeconds, deadline: null, expired: false };
  const [seconds, setSeconds] = useState<number>(clock.seconds);
  const running = clock.deadline !== null;
  const now = useServerClock(running, serverNow, TICK_MS);
  const live = ["faceoff", "playOrPass", "play", "steal"].includes(s.stage) || (s.stage === "suddenDeath" && !s.suddenDeath?.winner && !s.suddenDeath?.exhausted);
  if (!live) return null;
  const left = running ? secondsLeft(clock.deadline, now) : seconds;
  return (
    <section className={CARD_CLASS}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold">Answer clock</h3>
          <p className="text-xs text-muted">Counts down on the TV. It never calls a strike for you.</p>
        </div>
        {clock.expired ? (
          <span className="font-display text-3xl font-bold text-strike" role="timer">
            Time!
          </span>
        ) : running ? (
          <TimerRing secondsLeft={left} totalSeconds={clock.seconds} size="4rem" />
        ) : (
          <span className="font-display text-3xl font-bold text-ink tabular" role="timer">
            {left}s
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Clock length">
        {RULES.answerClockChoices.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={seconds === n}
            className={`pill !min-h-10 flex-1 justify-center ${seconds === n ? "!border-brand !bg-brand !text-on-brand" : ""}`}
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
      <p className="text-xs text-muted">It stops when you judge an answer or the game moves on.</p>
    </section>
  );
}
