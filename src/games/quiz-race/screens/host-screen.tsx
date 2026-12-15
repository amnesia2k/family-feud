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
import { HostReport } from "./host-report.tsx";
import { OptionMark, PlayerFace, POINTS_BADGE, QuizClock, teamName } from "./quiz-parts.tsx";
import { useQuizHost } from "./use-quiz.ts";

const CARD = "flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-4 sm:p-6";

/** Quiz Race's host console: start, watch answers arrive, reveal, move on. Built for a phone first. */
export default function QuizRaceHost({ room }: HostScreenProps) {
  const { view, online, serverNow, send, remove } = useQuizHost(room);
  const [busy, setBusy] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  if (!view) return null;

  async function run(call: Promise<Ack>) {
    setBusy(true);
    const ack = await call;
    setBusy(false);
    if (!ack.ok) notify.warning(ack.error ?? "Not accepted.", { id: "quiz-command" });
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
              Quiz Race · {view.packName} · <span className={`font-semibold ${online ? "text-success" : "text-strike"}`}>{online ? "● Live" : "↻ Offline"}</span>
            </p>
          </div>
          {/* Below 480px the code shares a row with the title and squeezes it to "Questi…", so it gets its own row. */}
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
                Put the board on the TV. Guests scan its QR code, or go to /join and type <strong className="font-mono">{view.code}</strong>. {view.total} questions are ready.
              </p>
              <a href={`/display/${room}`} target="_blank" rel="noopener" className={buttonClass("accent", "lg", "w-full sm:w-auto sm:self-start")}>
                <SiteIcon name="tv" /> Open TV board
              </a>
              <GameOptions view={view} />
              {view.pattern && (
                <div className="flex flex-col gap-2 rounded-[var(--radius-control)] bg-surface-tint p-3">
                  <p className="font-display font-bold">2-Step Join is on</p>
                  <p className="text-sm text-muted">Guests tap this pattern (it&apos;s on the TV) before they can play.</p>
                  <ol className="flex gap-2" aria-label="Join pattern">
                    {view.pattern.map((n, i) => (
                      <li key={i}>
                        <OptionMark index={n} />
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <Button size="lg" disabled={view.players.length === 0} onClick={() => command({ type: "start" })}>
                {view.players.length === 0 ? "Waiting for the first player" : `Start with ${view.players.length} player${view.players.length === 1 ? "" : "s"}`}
              </Button>
            </section>
          )}

          {(view.stage === "question" || view.stage === "reveal") && view.question && (
            <section className={CARD} aria-label="Question">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-1">
                  {(view.question.category || POINTS_BADGE[view.question.points]) && (
                    <span className="label">{[view.question.category, POINTS_BADGE[view.question.points]].filter(Boolean).join(" · ")}</span>
                  )}
                  <h2 className="font-display text-2xl leading-tight font-bold text-balance">{view.question.prompt}</h2>
                </div>
                {view.stage === "question" && <QuizClock opensAt={view.opensAt} deadline={view.deadline} total={view.question.seconds} serverNow={serverNow} size="4rem" />}
              </div>
              <Options view={view} />
              {view.stage === "question" ? (
                <>
                  <p className="text-muted">
                    {view.answeredCount} of {view.players.length} answered. Only you see the answer and the counts until the reveal.
                  </p>
                  <Button size="lg" onClick={() => command({ type: "reveal" })}>
                    Skip to results
                  </Button>
                </>
              ) : (
                <Button size="lg" onClick={() => command({ type: "next" })}>
                  {view.number >= view.total ? "Show the podium" : "Show the scoreboard"}
                </Button>
              )}
            </section>
          )}

          {view.stage === "standings" && (
            <section className={CARD} aria-label="Standings">
              <h2 className="font-display text-2xl font-bold">Scoreboard after question {view.number}</h2>
              <p className="text-muted">{view.mode === "teams" ? "The board shows every team." : "The board shows the top five."} Move on when the room is ready.</p>
              <Button size="lg" onClick={() => command({ type: "next" })}>
                Question {view.number + 1} of {view.total}
              </Button>
            </section>
          )}

          {view.stage === "final" && (
            <section className={CARD} aria-label="Game over">
              <h2 className="font-display text-2xl font-bold">Game over</h2>
              <p className="text-muted">The board shows the podium. {winnerLine(view)}</p>
              <Link href="/host/games/quiz-race" className={buttonClass("primary", "lg")}>
                <SiteIcon name="plus" /> New quiz
              </Link>
            </section>
          )}

          {view.stage === "final" && view.report.length > 0 && <HostReport view={view} />}
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          {view.pending.length > 0 && (
            <section className={CARD} aria-label="Still joining">
              <h2 className="font-display text-xl font-bold">Still joining ({view.pending.length})</h2>
              <p className="text-sm text-muted">These phones haven&apos;t tapped the 2-Step Join pattern yet. Remove anyone you don&apos;t know.</p>
              <ul className="flex flex-col gap-2">
                {view.pending.map((p) => (
                  <li key={p.id} className="flex items-center gap-3">
                    <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-8 w-8 text-xl" />
                    <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                    <Button variant="ghost" size="sm" onClick={() => run(remove(p.id))} aria-label={`Remove ${p.name}`}>
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className={CARD} aria-label="Players">
            <h2 className="font-display text-xl font-bold">Players ({view.players.length})</h2>
            {view.players.length === 0 ? (
              <p className="text-muted">Nobody yet. Code {view.code}.</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {view.players.map((p) => (
                  <li key={p.id} className="flex items-center gap-3">
                    {view.stage !== "lobby" && <span className="w-6 shrink-0 text-center font-display font-bold tabular-nums text-muted">{p.rank}</span>}
                    <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-10 w-10 text-2xl" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="text-sm text-muted">
                        {p.team !== null && `${teamName(p.team)} · `}
                        {p.score} pts · {p.online ? "online" : "offline"}
                        {view.stage === "question" && (p.answered ? " · answered" : "")}
                      </span>
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => run(remove(p.id))} aria-label={`Remove ${p.name}`}>
                      Remove
                    </Button>
                  </li>
                ))}
              </ol>
            )}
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
  if (view.stage === "standings") return "Scoreboard";
  return `Question ${view.number} of ${view.total}`;
}

function winnerLine(view: HostView): string {
  if (view.mode === "teams") {
    const top = view.teams[0];
    return top && top.members > 0 ? `The ${teamName(top.team)} won with ${top.score} points.` : "";
  }
  const top = view.players[0];
  return top ? `${top.name} won with ${top.score} points.` : "";
}

/** What the host chose at setup, so they can tell the room. */
function GameOptions({ view }: { view: HostView }) {
  const chips = [
    view.mode === "teams" ? `Team mode · ${view.teams.length} teams` : "Classic: everyone for themselves",
    view.pattern ? "2-Step Join" : null,
  ].filter((c): c is string => !!c);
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

/** The options with every right answer marked, and how many picked each (live while the question is open). */
function Options({ view }: { view: HostView }) {
  if (!view.question) return null;
  const counts = view.counts ?? view.liveCounts ?? [];
  return (
    <ol className="flex flex-col gap-2">
      {view.question.options.map((option, i) => {
        const right = view.answerKey?.includes(i) ?? false;
        return (
          <li key={i} className={`flex items-center gap-3 rounded-[var(--radius-control)] border-2 px-3 py-2 ${right ? "border-success bg-success/10" : "border-line"}`}>
            <OptionMark index={i} />
            <span className="min-w-0 flex-1 font-semibold break-words">
              {option || (view.question?.optionImages[i] ? "Picture answer" : "")}
              {right && <span className="ml-2 text-sm font-bold text-success">✓ right</span>}
            </span>
            <span className="shrink-0 font-display text-xl font-bold tabular-nums">{counts[i] ?? 0}</span>
          </li>
        );
      })}
    </ol>
  );
}
