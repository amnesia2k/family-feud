"use client";

import { useState } from "react";
import { notify } from "@/components/toast.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import type { Ack } from "@/platform/ack.ts";
import { PATTERN_LENGTH } from "../types.ts";
import type { PlayerView } from "../views.ts";
import { optionStyle, OptionMark, ordinal, POINTS_BADGE, QuizClock, teamName, teamStyle, useOptionsOpen } from "./quiz-parts.tsx";

/** A short buzz on tap, so the phone confirms the answer went in. */
const TAP_VIBRATE_MS = 30;
/** The four shapes, in option order, for the 2-Step Join pad. */
const PAD = [0, 1, 2, 3];

/** 2-Step Join: tap the shapes shown on the TV, in order. A wrong try clears and starts again. */
export function TwoStepJoin({ onVerify }: { onVerify: (pattern: number[]) => Promise<Ack> }) {
  const [taps, setTaps] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  async function tap(n: number) {
    if (busy) return;
    navigator.vibrate?.(TAP_VIBRATE_MS);
    const next = [...taps, n];
    setTaps(next);
    if (next.length < PATTERN_LENGTH) return;
    setBusy(true);
    const ack = await onVerify(next);
    setBusy(false);
    setTaps([]);
    if (!ack.ok) notify.warning(ack.error ?? "That's not it. Try again.", { id: "two-step" });
  }

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <div>
        <h1 className="font-display text-3xl font-bold">One more step</h1>
        <p className="mt-1 text-muted">Tap the shapes on the TV, in the same order.</p>
      </div>
      <ol className="flex gap-2" aria-label={`${taps.length} of ${PATTERN_LENGTH} tapped`}>
        {Array.from({ length: PATTERN_LENGTH }, (_, i) => (
          <li key={i} className="grid h-12 w-12 place-items-center rounded-[var(--radius-control)] border-2 border-dashed border-line">
            {taps[i] !== undefined && <OptionMark index={taps[i]} className="h-10 w-10" iconClassName="h-6 w-6" />}
          </li>
        ))}
      </ol>
      <div className="grid w-full grid-cols-2 gap-3">
        {PAD.map((n) => {
          const style = optionStyle(n);
          return (
            <button
              key={n}
              type="button"
              disabled={busy}
              onClick={() => tap(n)}
              className={`grid min-h-24 place-items-center rounded-[var(--radius-sheet)] transition-transform active:translate-y-1 disabled:opacity-50 ${style.fill}`}
              style={{ boxShadow: `0 6px 0 ${style.edge}` }}
            >
              <TeamShape shape={style.shape} className="h-12 w-12" label={`${style.colour} ${style.shape}`} />
            </button>
          );
        })}
      </div>
      {taps.length > 0 && !busy && (
        <button type="button" className="text-sm font-semibold text-muted hover:underline" onClick={() => setTaps([])}>
          Start again
        </button>
      )}
    </div>
  );
}

/** "You're on the Blue team", with its shape. */
export function TeamTag({ team }: { team: number }) {
  const style = teamStyle(team);
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-display font-bold ${style.fill}`}>
      <TeamShape shape={style.shape} className="h-5 w-5" />
      {teamName(team)}
    </span>
  );
}

/**
 * The answer pad: the question is on the TV, so the phone shows only the
 * colours and shapes (the option text is there for screen readers). True or
 * false gets two tall buttons.
 */
export function AnswerPad({ view, serverNow, onPick }: { view: PlayerView; serverNow: () => number; onPick: (choice: number) => void }) {
  const { open } = useOptionsOpen(view.opensAt, view.deadline, serverNow);
  const q = view.question;
  if (!q) return null;
  if (view.yourAnswer !== null) {
    const style = optionStyle(view.yourAnswer);
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center" role="status">
        <span className={`grid h-24 w-24 place-items-center rounded-[var(--radius-sheet)] ${style.fill}`} style={{ boxShadow: `0 6px 0 ${style.edge}` }}>
          <TeamShape shape={style.shape} className="h-12 w-12" label={`${style.colour} ${style.shape}`} />
        </span>
        <h1 className="font-display text-3xl font-bold">Answer in!</h1>
        <p className="text-muted">
          {view.answeredCount} of {view.players.length} have answered. Fingers crossed…
        </p>
      </div>
    );
  }
  const badge = POINTS_BADGE[q.points];
  const tall = q.options.length === 2;
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display font-bold">
            Question {view.number} of {view.total}
          </p>
          <p className="text-sm text-muted">{open ? "Pick the answer from the TV" : "Read the question on the TV…"}</p>
          {badge && <p className="mt-1 inline-block rounded-full bg-accent px-3 py-0.5 font-display text-sm font-bold text-on-accent">{badge}</p>}
        </div>
        <QuizClock opensAt={view.opensAt} deadline={view.deadline} total={q.seconds} serverNow={serverNow} size="3.5rem" />
      </div>
      <div className={`grid gap-3 ${tall ? "grid-cols-1" : "grid-cols-2"}`} role="group" aria-label="Answers">
        {q.options.map((option, i) => {
          const style = optionStyle(i);
          return (
            <button
              key={i}
              type="button"
              disabled={!open}
              onClick={() => {
                navigator.vibrate?.(TAP_VIBRATE_MS);
                onPick(i);
              }}
              className={`grid place-items-center rounded-[var(--radius-sheet)] p-3 transition-transform active:translate-y-1 disabled:opacity-50 ${tall ? "min-h-36" : "min-h-40"} ${style.fill}`}
              style={{ boxShadow: `0 6px 0 ${style.edge}` }}
            >
              <TeamShape shape={style.shape} className="h-16 w-16" label={`${style.colour} ${style.shape}: ${option || `answer ${i + 1}`}`} />
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Right or wrong, the points, and where that leaves you. */
export function ResultCard({ view }: { view: PlayerView }) {
  const result = view.yourResult;
  const right = view.correct ?? [];
  const pointless = view.question?.points === "none";
  return (
    <div className="flex flex-col items-center gap-4 py-4 text-center" role="status">
      {result?.correct ? (
        <>
          <h1 className="font-display text-4xl font-bold text-success">Correct!</h1>
          <p className="font-display text-5xl font-bold tabular-nums">{pointless ? "No points round" : `+${result.points}`}</p>
          {view.you && view.you.streak >= 2 && <p className="rounded-full bg-accent px-4 py-1 font-display font-bold text-on-accent">{view.you.streak} in a row</p>}
        </>
      ) : (
        <>
          <h1 className="font-display text-4xl font-bold text-strike">{view.yourAnswer === null ? "Time's up!" : "Not this time"}</h1>
          {right.length > 0 && (
            <p className="flex flex-wrap items-center justify-center gap-2 text-lg">
              The answer was
              {right.map((i) => (
                <OptionMark key={i} index={i} className="h-8 w-8" iconClassName="h-5 w-5" />
              ))}
            </p>
          )}
        </>
      )}
      {view.you && view.mode === "classic" && <p className="font-display text-xl font-bold">You&apos;re {ordinal(view.you.rank)}</p>}
      {view.yourTeam && (
        <p className="flex items-center gap-2 font-display text-lg font-bold">
          <TeamTag team={view.yourTeam.team} /> is {ordinal(view.yourTeam.rank)}
        </p>
      )}
    </div>
  );
}
