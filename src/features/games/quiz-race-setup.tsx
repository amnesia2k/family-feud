"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { type ReactNode, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { GameRulesButton } from "@/features/how-to-play/game-rules-button.tsx";
import type { QuizPackDetail } from "@/games/quiz/types.ts";
import { QUIZ_RACE_ID } from "@/games/quiz-race/plugin.ts";
import { DEFAULT_SECONDS, DEFAULT_TEAMS, MAX_TEAMS, MIN_TEAMS, type Mode } from "@/games/quiz-race/types.ts";
import { QuizRaceOptions, type RaceToggles } from "./quiz-race-options.tsx";
import type { PackSummary } from "@/platform/game-plugin.ts";
import { api } from "../../../convex/_generated/api";

/** Answer times a host can pick, in seconds. Questions that set their own keep it. */
const SECONDS_CHOICES = [10, DEFAULT_SECONDS, 30] as const;
const SECONDS_HINT: Record<(typeof SECONDS_CHOICES)[number], string> = { 10: "Quick", 20: "Standard", 30: "Relaxed" };

/** Quiz Race setup: pick a pack and an answer time, then open the room. */
export function QuizRaceSetup() {
  const router = useRouter();
  // The server re-parses every pack with the quiz format, so the detail cast is safe.
  const packs = useQuery(api.packs.list, { gameId: QUIZ_RACE_ID }) as PackSummary<QuizPackDetail>[] | undefined;
  const createRoom = useMutation(api.rooms.create);
  const [chosenPack, setChosenPack] = useState("");
  const [seconds, setSeconds] = useState<number>(DEFAULT_SECONDS);
  const [mode, setMode] = useState<Mode>("classic");
  const [teams, setTeams] = useState<number>(DEFAULT_TEAMS);
  const [toggles, setToggles] = useState<RaceToggles>({ shuffle: false, friendlyNames: false, twoStep: false });
  const [busy, setBusy] = useState(false);
  // Until the host picks one, preselect the first pack that can start a game.
  const packId = chosenPack || packs?.find((p) => p.playable)?.id || "";
  const selected = packs?.find((p) => p.id === packId);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await notify.promise(createRoom({ gameId: QUIZ_RACE_ID, packId, settings: { seconds, mode, teams, ...toggles }, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }), {
        loading: "Creating your room…",
        success: (res) => `Room ${res.code} is ready`,
        error: (err) => errorMessage(err, "Couldn't create the room. Check the connection and try again."),
      });
      router.push(`/host/${r.roomId}`);
    } catch {
      // The toast already explains it.
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <header className="flex flex-col gap-3">
        <Link href="/host" className="flex items-center gap-1.5 self-start font-display font-bold text-muted hover:text-brand">
          <SiteIcon name="back" className="h-4 w-4" /> All games
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-display font-bold text-brand">Set up a game</p>
            <h1 className="font-display text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Quiz Race</h1>
            <p className="mt-2 max-w-2xl text-lg text-pretty text-muted">Pick the questions, the answer time and how the room plays. Everyone answers on their own phone.</p>
          </div>
          <GameRulesButton gameId={QUIZ_RACE_ID} className="flex items-center gap-1.5 font-display font-bold text-brand hover:underline">
            <SiteIcon name="help" className="h-5 w-5" /> How to play
          </GameRulesButton>
        </div>
      </header>

      <form onSubmit={create} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Step number={1} title="Choose the questions" hint="Built-in packs are ready to go.">
            {packs === undefined ? (
              <div className="grid gap-3 sm:grid-cols-2" aria-busy="true">
                {[0, 1].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-[var(--radius-control)] bg-surface-tint" />
                ))}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Question pack">
                {packs.map((p) => {
                  const on = p.id === packId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={!p.playable}
                      onClick={() => setChosenPack(p.id)}
                      className={`flex flex-col items-start gap-2 rounded-[var(--radius-control)] border-2 p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        on ? "border-brand bg-brand-wash" : "border-line bg-paper hover:border-brand/50"
                      }`}
                    >
                      <span className="flex w-full items-start justify-between gap-2">
                        <span className="font-display text-lg leading-tight font-bold">{p.name}</span>
                        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${on ? "border-brand bg-brand text-on-brand" : "border-line"}`} aria-hidden="true">
                          {on && <SiteIcon name="check" className="h-3.5 w-3.5" />}
                        </span>
                      </span>
                      <span className="flex flex-wrap gap-1.5">
                        <Chip>{p.detail.questions} questions</Chip>
                        {p.builtIn && <Chip tone="brand">Built-in</Chip>}
                        {!p.playable && (
                          <Chip tone="strike">
                            {p.errors} issue{p.errors === 1 ? "" : "s"} to fix
                          </Chip>
                        )}
                      </span>
                      {p.detail.categories.length > 0 && <span className="text-sm text-muted">{p.detail.categories.join(" · ")}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </Step>

          <Step number={2} title="Answer time" hint="How long each question stays open once the answers appear.">
            <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Answer time">
              {SECONDS_CHOICES.map((s) => {
                const on = s === seconds;
                return (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setSeconds(s)}
                    className={`flex flex-col items-center gap-0.5 rounded-[var(--radius-control)] border-2 p-3 transition-colors ${on ? "border-brand bg-brand-wash" : "border-line bg-paper hover:border-brand/50"}`}
                  >
                    <span className="font-display text-2xl font-bold tabular-nums">{s}s</span>
                    <span className="text-sm text-muted">{SECONDS_HINT[s]}</span>
                  </button>
                );
              })}
            </div>
          </Step>

          <Step number={3} title="How the room plays" hint="Every phone for itself, or teams, plus a few extras.">
            <QuizRaceOptions mode={mode} onMode={setMode} teams={teams} onTeams={setTeams} teamRange={[MIN_TEAMS, MAX_TEAMS]} toggles={toggles} onToggles={setToggles} />
          </Step>
        </div>

        <aside className="flex flex-col gap-4 rounded-[var(--radius-sheet)] bg-scene p-6 text-on-scene lg:sticky lg:top-8" style={{ boxShadow: "0 6px 0 var(--color-scene-screen)" }} aria-label="Game summary">
          <h2 className="font-display text-xl font-bold">Tonight&apos;s quiz</h2>
          <dl className="flex flex-col gap-3 text-sm">
            <SummaryRow label="Questions">{selected ? `${selected.name} (${selected.detail.questions})` : "Pick a pack"}</SummaryRow>
            <SummaryRow label="Answer time">{seconds} seconds a question</SummaryRow>
            <SummaryRow label="Mode">{mode === "teams" ? `${teams} teams, scored on their players' average` : "Classic: everyone for themselves"}</SummaryRow>
            <SummaryRow label="Extras">{extrasLine(toggles)}</SummaryRow>
            <SummaryRow label="Players">Up to 100, each on their own phone</SummaryRow>
          </dl>
          <Button type="submit" variant="accent" size="lg" className="w-full" loading={busy} loadingLabel="Creating…" disabled={!packId} icon={<SiteIcon name="play" className="h-5 w-5" />}>
            Create room
          </Button>
          <p className="text-center text-xs opacity-75">You&apos;ll get a room code and a QR for the TV.</p>
        </aside>
      </form>
    </AppShell>
  );
}

function Step({ number, title, hint, children }: { number: number; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 sm:p-6" aria-labelledby={`step-${number}`}>
      <div className="flex items-start gap-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand font-display text-lg font-bold text-on-brand" style={{ boxShadow: "0 3px 0 var(--color-brand-edge)" }} aria-hidden="true">
          {number}
        </span>
        <div>
          <h2 id={`step-${number}`} className="font-display text-xl font-bold">
            {title}
          </h2>
          <p className="text-sm text-muted">{hint}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-display text-xs font-bold tracking-wide uppercase opacity-70">{label}</dt>
      <dd className="mt-0.5 text-pretty">{children}</dd>
    </div>
  );
}

function extrasLine(t: RaceToggles): string {
  const on = [t.shuffle && "shuffled questions", t.friendlyNames && "friendly names", t.twoStep && "2-Step Join"].filter(Boolean);
  return on.length ? on.join(", ") : "None";
}
