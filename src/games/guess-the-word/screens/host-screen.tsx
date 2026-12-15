"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { Button, buttonClass } from "@/components/ui/button.tsx";
import { useConfirm } from "@/components/ui/confirm-dialog.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import type { Ack } from "@/platform/ack.ts";
import type { HostScreenProps } from "@/platform/shells/screens.ts";
import type { HostCommand } from "../types.ts";
import type { HostView } from "../views.ts";
import { byRank, MODE_COPY, passesLine, PlayerFace, TeamMark, teamName, TurnClock, winnerLine } from "./word-parts.tsx";
import { useWordsHost } from "./use-words.ts";

const CARD = "flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-4 sm:p-6";

/** Guess the Word's host console: start each turn, keep an eye on the clock, fix the score, move on. Built for a phone first. */
export default function GuessTheWordHost({ room }: HostScreenProps) {
  const { view, online, serverNow, send, remove } = useWordsHost(room);
  const [busy, setBusy] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  if (!view) return null;

  async function run(call: Promise<Ack>) {
    setBusy(true);
    const ack = await call;
    setBusy(false);
    if (!ack.ok) notify.warning(ack.error ?? "Not accepted.", { id: "words-command" });
    return ack.ok;
  }
  const command = (cmd: HostCommand) => run(send(cmd, view.stageId));

  async function endGame() {
    const ok = await confirm({
      title: "End the game now?",
      body: "The scores so far become final on the board and every phone.",
      confirmLabel: "End game",
      cancelLabel: "Keep playing",
      tone: "danger",
    });
    if (ok) await command({ type: "finish" });
  }

  const giver = view.giver?.name ?? "Nobody";
  return (
    <main className="felt-table min-h-dvh">
      {confirmDialog}
      <header className="sticky top-0 z-30 border-b-2 border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-3 py-2.5 sm:px-4">
          <Link href="/host" className="mode-toggle shrink-0 max-sm:!hidden" aria-label="Your games" title="Your games">
            <SiteIcon name="back" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-lg leading-tight font-bold sm:text-xl">{stageTitle(view)}</h1>
            <p className="truncate text-xs text-muted">
              Guess the Word · {MODE_COPY[view.mode].name} · {view.packName} ·{" "}
              <span className={`font-semibold ${online ? "text-success" : "text-strike"}`}>{online ? "● Live" : "↻ Offline"}</span>
            </p>
          </div>
          {/* Below 480px the code shares a row with the title and squeezes it, so it gets its own row. */}
          <div className="flex justify-center max-[479px]:order-last max-[479px]:basis-full">
            <RoomCode code={view.code} size="sm" />
          </div>
          <a href={`/display/${room}`} target="_blank" rel="noopener" className="mode-toggle shrink-0" aria-label="Open TV board" title="Open TV board">
            <SiteIcon name="tv" />
          </a>
          <ModeToggle />
        </div>
      </header>

      <fieldset disabled={busy || !online} className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          {view.stage === "lobby" && (
            <section className={CARD} aria-label="Lobby">
              <h2 className="font-display text-2xl font-bold">Waiting for players</h2>
              <p className="text-muted">
                Put the board on the TV. Guests scan its QR code, or go to /join and type <strong className="font-mono">{view.code}</strong>. Phones are dealt into {view.teams.length} teams as they join.
              </p>
              <a href={`/display/${room}`} target="_blank" rel="noopener" className={buttonClass("accent", "lg", "w-full sm:w-auto sm:self-start")}>
                <SiteIcon name="tv" /> Open TV board
              </a>
              <GameOptions view={view} />
              <Button size="lg" disabled={view.teams.some((t) => t.members === 0)} onClick={() => command({ type: "start" })}>
                {view.teams.some((t) => t.members === 0) ? "Every team needs a player" : `Start with ${view.players.length} players`}
              </Button>
            </section>
          )}

          {view.stage === "ready" && view.team !== null && (
            <section className={CARD} aria-label="Next turn">
              <div className="flex items-center gap-3">
                <TeamMark team={view.team} className="h-12 w-12" />
                <div>
                  <h2 className="font-display text-2xl font-bold">{teamName(view.team)} is up</h2>
                  <p className="text-muted">{view.giver ? `${giver} gives the clues. They can start the clock from their phone.` : "This team has nobody to give clues."}</p>
                </div>
              </div>
              <p className="text-sm text-muted">
                {MODE_COPY[view.mode].rule} {view.seconds} seconds on the clock. {passesLine(0, view.passLimit) ?? "Unlimited passes."}
              </p>
              {view.giver && (
                <Button size="lg" onClick={() => command({ type: "go" })} icon={<SiteIcon name="play" className="h-5 w-5" />}>
                  Start the clock
                </Button>
              )}
              <Button variant="secondary" onClick={() => command({ type: "skip" })}>
                {view.giver && (view.teams.find((t) => t.team === view.team)?.members ?? 0) > 1 ? "Someone else gives clues" : "Skip this team's turn"}
              </Button>
            </section>
          )}

          {view.stage === "turn" && view.team !== null && (
            <section className={CARD} aria-label="Turn">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold">
                    {teamName(view.team)}: {view.turnCorrect} so far
                  </h2>
                  <p className="text-muted">
                    {giver} has the word. {passesLine(view.passes, view.passLimit) ?? `${view.passes} passed`}
                  </p>
                </div>
                <TurnClock deadline={view.deadline} total={view.seconds} serverNow={serverNow} size="4rem" />
              </div>
              <p className="text-sm text-muted">Only {giver}&apos;s phone shows the word. If their phone acts up, tap for them here.</p>
              <div className="grid grid-cols-2 gap-3">
                <Button size="lg" onClick={() => command({ type: "correct", card: view.card })} icon={<SiteIcon name="check" className="h-5 w-5" />}>
                  Got it
                </Button>
                <Button size="lg" variant="secondary" disabled={view.passLimit !== null && view.passes >= view.passLimit} onClick={() => command({ type: "pass", card: view.card })}>
                  Pass
                </Button>
              </div>
              <Button variant="ghost" onClick={() => command({ type: "endTurn" })}>
                Stop the clock
              </Button>
            </section>
          )}

          {view.stage === "review" && view.team !== null && (
            <section className={CARD} aria-label="Turn review">
              <h2 className="font-display text-2xl font-bold">
                {teamName(view.team)} got {view.turnCorrect}
              </h2>
              <p className="text-muted">Tap a word to fix it if the room disagrees.</p>
              <TurnWords view={view} onFix={(index) => command({ type: "fix", index })} />
              <Button size="lg" onClick={() => command({ type: "next" })}>
                {view.turn >= view.totalTurns || view.wordsLeft === 0 ? "Show the final scores" : `Next: ${teamName((view.turn % view.teams.length) + 1)}`}
              </Button>
            </section>
          )}

          {view.stage === "final" && (
            <section className={CARD} aria-label="Game over">
              <h2 className="font-display text-2xl font-bold">Game over</h2>
              <p className="text-muted">The board shows the final scores. {winnerLine(view.teams)}</p>
              {view.history.length > 0 && <History view={view} />}
              <Link href="/host/games/guess-the-word" className={buttonClass("primary", "lg")}>
                <SiteIcon name="plus" /> New game
              </Link>
            </section>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <section className={CARD} aria-label="Teams">
            <h2 className="font-display text-xl font-bold">Teams ({view.players.length} players)</h2>
            {view.teams.map((t) => (
              <div key={t.team} className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <TeamMark team={t.team} className="h-7 w-7" />
                  <span className="flex-1 font-display font-bold">{teamName(t.team)}</span>
                  <span className="font-display text-xl font-bold tabular-nums">{t.score}</span>
                </div>
                <ul className="flex flex-col gap-1.5 pl-9">
                  {view.players
                    .filter((p) => p.team === t.team)
                    .map((p) => (
                      <li key={p.id} className="flex items-center gap-2">
                        <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-8 w-8 text-xl" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">
                            {p.name}
                            {p.id === view.giver?.id && <span className="ml-1.5 text-xs font-bold text-brand">clues</span>}
                          </span>
                          <span className="text-xs text-muted">{p.online ? "online" : "offline"}</span>
                        </span>
                        <Button variant="ghost" size="sm" onClick={() => run(remove(p.id))} aria-label={`Remove ${p.name}`}>
                          Remove
                        </Button>
                      </li>
                    ))}
                  {t.members === 0 && <li className="text-sm text-muted">Nobody yet</li>}
                </ul>
              </div>
            ))}
          </section>
          {view.stage !== "final" && (
            <Button variant="secondary" onClick={endGame}>
              End the game
            </Button>
          )}
        </aside>
      </fieldset>
    </main>
  );
}

function stageTitle(view: HostView): string {
  if (view.stage === "lobby") return "Waiting for players";
  if (view.stage === "final") return "Game over";
  return `Turn ${view.turn} of ${view.totalTurns}`;
}

/** What the host chose at setup, so they can tell the room. */
function GameOptions({ view }: { view: HostView }) {
  const chips = [
    `${MODE_COPY[view.mode].name} mode`,
    `${view.teams.length} teams`,
    `${view.seconds}s turns`,
    `${view.rounds} round${view.rounds === 1 ? "" : "s"}`,
    view.passLimit === null ? "Unlimited passes" : view.passLimit === 0 ? "No passing" : `${view.passLimit} passes a turn`,
    `${view.wordsLeft} words`,
  ];
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Game options">
      {chips.map((c) => (
        <li key={c} className="rounded-full border-2 border-line px-3 py-1 text-sm font-semibold">
          {c}
        </li>
      ))}
    </ul>
  );
}

/** The turn's words: tap one to flip it between got it and missed. */
function TurnWords({ view, onFix }: { view: HostView; onFix: (index: number) => void }) {
  const words = view.turnWords ?? [];
  if (words.length === 0) return <p className="text-muted">No words this turn.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {words.map((w, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={() => onFix(i)}
            aria-pressed={w.correct}
            className={`flex w-full items-center gap-3 rounded-[var(--radius-control)] border-2 px-3 py-2 text-left transition-colors ${w.correct ? "border-success bg-success/10" : "border-line"}`}
          >
            <SiteIcon name={w.correct ? "check" : "close"} className={`h-5 w-5 shrink-0 ${w.correct ? "text-success" : "text-muted"}`} />
            <span className="min-w-0 flex-1 font-semibold break-words">{w.word}</span>
            <span className="text-sm text-muted">{w.correct ? "Got it" : "Missed"}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Every turn played, for the host's wrap-up. */
function History({ view }: { view: HostView }) {
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-1.5" aria-label="Final scores">
        {byRank(view.teams).map((t) => (
          <li key={t.team} className="flex items-center gap-2">
            <span className="w-6 text-center font-display font-bold text-muted tabular-nums">{t.rank}</span>
            <TeamMark team={t.team} className="h-7 w-7" />
            <span className="flex-1 font-semibold">{teamName(t.team)}</span>
            <span className="font-display text-lg font-bold tabular-nums">{t.score}</span>
          </li>
        ))}
      </ol>
      <details>
        <summary className="cursor-pointer font-display font-bold">Every turn ({view.history.length})</summary>
        <ol className="mt-2 flex flex-col gap-1 text-sm">
          {view.history.map((h, i) => (
            <li key={i} className="flex gap-2">
              <span className="w-6 text-muted tabular-nums">{i + 1}.</span>
              <span className="flex-1">
                {teamName(h.team)} · {h.giver || "Someone who left"}
              </span>
              <span className="tabular-nums">
                {h.correct} got · {h.passed} passed
              </span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
