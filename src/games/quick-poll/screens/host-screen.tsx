"use client";

import Link from "next/link";
import { useState } from "react";
import { notify } from "@/components/toast.tsx";
import { Button, buttonClass } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import type { Ack } from "@/platform/ack.ts";
import type { HostScreenProps } from "@/platform/shells/screens.ts";
import { DEFAULT_SECONDS, MAX_OPTIONS, MAX_SECONDS, MIN_OPTIONS, MIN_SECONDS, OPTION_MAX, QUESTION_MAX } from "../types.ts";
import type { HostView } from "../views.ts";
import { Countdown, PlayerFace, TallyBars } from "./poll-parts.tsx";
import { usePollHost } from "./use-poll.ts";

const CARD = "flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-4 sm:p-5";

/** Quick Poll's host console: ask, watch the votes come in, reveal, repeat. */
export default function QuickPollHost({ room }: HostScreenProps) {
  const { view, online, serverNow, send, remove } = usePollHost(room);
  const [busy, setBusy] = useState(false);
  if (!view) return null;

  async function run(call: Promise<Ack>) {
    setBusy(true);
    const ack = await call;
    setBusy(false);
    if (!ack.ok) notify.warning(ack.error ?? "Not accepted.", { id: "poll-command" });
    return ack.ok;
  }

  return (
    <main className="felt-table min-h-dvh">
      <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
        <div className="flex items-center gap-3">
          <Link href="/host" className={buttonClass("ghost", "sm")}>
            ← Games
          </Link>
          <h1 className="font-display text-2xl font-bold">Quick Poll</h1>
          <Chip tone="accent">Test game</Chip>
        </div>
        <div className="flex items-center gap-2">
          <RoomCode code={view.code} size="sm" />
          <Link href={`/display/${room}`} target="_blank" className={buttonClass("secondary", "sm")}>
            Open the board
          </Link>
          <ModeToggle />
        </div>
      </header>
      <fieldset disabled={busy || !online} className="mx-auto grid w-full max-w-5xl gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          {view.stage === "voting" && view.poll ? (
            <section className={CARD} aria-label="Voting">
              <div className="flex items-start justify-between gap-4">
                <h2 className="font-display text-2xl font-bold text-balance">{view.poll.question}</h2>
                <Countdown deadline={view.deadline} total={view.poll.seconds} serverNow={serverNow} />
              </div>
              <p className="text-muted">
                {view.votedCount} of {view.players.length} voted. Only you can see the counts until you reveal.
              </p>
              <TallyBars options={view.poll.options} tally={view.liveTally} favourites={null} />
              <Button size="lg" onClick={() => run(send({ type: "reveal" }, view.stageId))}>
                Reveal now
              </Button>
            </section>
          ) : view.stage === "finished" ? (
            <section className={CARD}>
              <h2 className="font-display text-2xl font-bold">Game over</h2>
              <p className="text-muted">The board shows the final leaderboard.</p>
            </section>
          ) : (
            <>
              {view.stage === "revealed" && view.poll && view.tally && (
                <section className={CARD} aria-label="Results">
                  <h2 className="font-display text-xl font-bold">{view.poll.question}</h2>
                  <TallyBars options={view.poll.options} tally={view.tally} favourites={view.favourites} />
                </section>
              )}
              <AskForm view={view} onAsk={(poll) => run(send({ type: "ask", poll }, view.stageId))} />
            </>
          )}
        </div>
        <aside className="flex min-w-0 flex-col gap-4">
          <section className={CARD} aria-label="Players">
            <h2 className="font-display text-xl font-bold">Players ({view.players.length})</h2>
            {view.players.length === 0 ? (
              <p className="text-muted">Players join at /join with code {view.code}.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {view.players.map((p) => (
                  <li key={p.id} className="flex items-center gap-3">
                    <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="text-sm text-muted">
                        {p.score} pt{p.score === 1 ? "" : "s"} · {p.online ? "online" : "offline"}
                        {view.stage === "voting" && (p.voted ? " · voted" : "")}
                      </span>
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => run(remove(p.id))} aria-label={`Remove ${p.name}`}>
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {view.stage !== "finished" && (
            <Button variant="secondary" onClick={() => run(send({ type: "finish" }, view.stageId))}>
              End the game
            </Button>
          )}
        </aside>
      </fieldset>
    </main>
  );
}

function AskForm({ view, onAsk }: { view: HostView; onAsk: (poll: { question: string; options: string[]; seconds: number }) => Promise<boolean> }) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [seconds, setSeconds] = useState(DEFAULT_SECONDS);
  const ready = question.trim() !== "" && options.every((o) => o.trim() !== "");

  return (
    <form
      className={CARD}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ready) return;
        if (await onAsk({ question, options, seconds })) {
          setQuestion("");
          setOptions(["", ""]);
        }
      }}
    >
      <h2 className="font-display text-xl font-bold">{view.round === 0 ? "Ask the first question" : "Ask the next question"}</h2>
      <div className="flex flex-col gap-1">
        <label className="label" htmlFor="poll-question">
          Question
        </label>
        <input id="poll-question" className="input" value={question} maxLength={QUESTION_MAX} onChange={(e) => setQuestion(e.target.value)} placeholder="Jollof or fried rice?" autoComplete="off" />
      </div>
      {options.map((o, i) => (
        <div key={i} className="flex items-end gap-2">
          <div className="flex flex-1 flex-col gap-1">
            <label className="label" htmlFor={`poll-option-${i}`}>
              Option {i + 1}
            </label>
            <input
              id={`poll-option-${i}`}
              className="input"
              value={o}
              maxLength={OPTION_MAX}
              autoComplete="off"
              onChange={(e) => setOptions((all) => all.map((x, j) => (j === i ? e.target.value : x)))}
            />
          </div>
          {options.length > MIN_OPTIONS && (
            <Button variant="ghost" size="sm" onClick={() => setOptions((all) => all.filter((_, j) => j !== i))} aria-label={`Remove option ${i + 1}`}>
              Remove
            </Button>
          )}
        </div>
      ))}
      <div className="flex flex-wrap items-end gap-3">
        {options.length < MAX_OPTIONS && (
          <Button variant="secondary" size="sm" onClick={() => setOptions((all) => [...all, ""])}>
            Add an option
          </Button>
        )}
        <div className="flex flex-col gap-1">
          <label className="label" htmlFor="poll-seconds">
            Seconds to vote
          </label>
          <input id="poll-seconds" type="number" className="input w-28" min={MIN_SECONDS} max={MAX_SECONDS} value={seconds} onChange={(e) => setSeconds(Number(e.target.value))} />
        </div>
      </div>
      <Button type="submit" size="lg" disabled={!ready}>
        Start voting
      </Button>
    </form>
  );
}
