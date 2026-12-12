"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { useSurveySaysPacks } from "@/features/packs/survey-says-packs.ts";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/app-shell";
import { rulesSummary, RulesEditor } from "@/components/rules-editor.tsx";
import { SiteIcon } from "@/components/site-icon";
import { GameRulesButton } from "@/features/how-to-play/game-rules-button.tsx";
import { notify } from "@/components/toast.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { DEFAULT_RULES, type GameRules, packFitsRules, parseRules } from "@/games/survey-says/rules.ts";
import { SURVEY_SAYS_ID } from "@/games/survey-says/plugin.ts";
import { api } from "../../../convex/_generated/api";

/** The host's last-used rules, remembered on this device. */
const RULES_KEY = "ff:last-rules";

const noopSubscribe = () => () => {};

/** The raw saved rules: a string, so React can compare snapshots cheaply. */
function readSavedRules(): string | null {
  try {
    return localStorage.getItem(RULES_KEY);
  } catch {
    return null; // storage unavailable
  }
}

function savedRules(raw: string | null): GameRules | null {
  try {
    const parsed = raw ? parseRules(JSON.parse(raw)) : null;
    return parsed && "rules" in parsed ? parsed.rules : null;
  } catch {
    return null; // old or damaged data: keep the defaults
  }
}

/** Survey Says setup: choose a pack, name a prize, pick the rules, open the room. */
export function SurveySaysSetup() {
  const router = useRouter();
  const packs = useSurveySaysPacks();
  const createRoom = useMutation(api.rooms.create);
  const [chosenPack, setChosenPack] = useState("");
  const [prize, setPrize] = useState("");
  const [busy, setBusy] = useState(false);
  // The host's edits win; until then, the rules they used last time here.
  const [editedRules, setRules] = useState<GameRules | null>(null);
  const lastRules = useSyncExternalStore(noopSubscribe, readSavedRules, () => null);
  const rules = editedRules ?? savedRules(lastRules) ?? DEFAULT_RULES;
  // Until the host picks one, preselect the first pack that can start a game.
  const packId = chosenPack || packs?.find((p) => p.playable)?.id || "";
  const selected = packs?.find((p) => p.id === packId);
  const misfit = selected ? packFitsRules(selected.detail.mainQuestions, rules) : null;

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await notify.promise(createRoom({ gameId: SURVEY_SAYS_ID, packId, settings: { prize, rules }, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }), {
        loading: "Creating your room…",
        success: (res) => `Room ${res.code} is ready`,
        error: (err) => errorMessage(err, "Couldn't create the room. Check the connection and try again."),
      });
      try {
        localStorage.setItem(RULES_KEY, JSON.stringify(rules));
      } catch {
        /* storage unavailable */
      }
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
            <h1 className="font-display text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Survey Says</h1>
            <p className="mt-2 max-w-2xl text-lg text-pretty text-muted">Three quick choices, then put the board on the TV. Teams name themselves when they scan the code.</p>
          </div>
          <GameRulesButton gameId="survey-says" className="flex items-center gap-1.5 font-display font-bold text-brand hover:underline">
            <SiteIcon name="help" className="h-5 w-5" /> How to play
          </GameRulesButton>
        </div>
      </header>

      <form onSubmit={create} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-6">
          <Step number={1} title="Choose the questions" hint="Built-in packs are ready to go. Your own packs show up here too.">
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
                        <Chip>{p.detail.mainQuestions} questions</Chip>
                        {p.builtIn && <Chip tone="brand">Built-in</Chip>}
                        {p.detail.practice && <Chip tone="accent">Practice counts</Chip>}
                        {!p.playable && (
                          <Chip tone="strike">
                            {p.errors} issue{p.errors === 1 ? "" : "s"} to fix
                          </Chip>
                        )}
                      </span>
                    </button>
                  );
                })}
                <Link
                  href="/host/packs"
                  className="flex min-h-24 items-center justify-center gap-2 rounded-[var(--radius-control)] border-2 border-dashed border-line p-4 font-display font-bold text-muted hover:border-brand hover:text-brand"
                >
                  <SiteIcon name="plus" className="h-5 w-5" /> Write your own pack
                </Link>
              </div>
            )}
            {selected?.detail.practice && <p className="text-sm text-muted">Practice counts are written for rehearsal, not taken from a real survey.</p>}
          </Step>

          <Step number={2} title="Name the Fast Money prize" hint="Optional. It shows on the TV before the final round.">
            <label className="sr-only" htmlFor="prize">
              Fast Money prize
            </label>
            <input id="prize" className="input" value={prize} onChange={(e) => setPrize(e.target.value)} placeholder="Bragging rights" maxLength={80} />
          </Step>

          <Step number={3} title="Pick the rules" hint="Start from a preset. You can still change them in the lobby.">
            <RulesEditor value={rules} onChange={setRules} packQuestions={selected?.detail.mainQuestions} />
          </Step>
        </div>

        <aside className="flex flex-col gap-4 rounded-[var(--radius-sheet)] bg-scene p-6 text-on-scene lg:sticky lg:top-8" style={{ boxShadow: "0 6px 0 var(--color-scene-screen)" }} aria-label="Game summary">
          <h2 className="font-display text-xl font-bold">Tonight&apos;s game</h2>
          <dl className="flex flex-col gap-3 text-sm">
            <SummaryRow label="Questions">{selected?.name ?? "Pick a pack"}</SummaryRow>
            <SummaryRow label="Prize">{prize.trim() || "Bragging rights"}</SummaryRow>
            <SummaryRow label="Rules">{rulesSummary(rules)}</SummaryRow>
          </dl>
          {misfit && <p className="rounded-[var(--radius-control)] bg-strike/20 p-3 text-sm">{misfit}</p>}
          <Button type="submit" variant="accent" size="lg" className="w-full" loading={busy} loadingLabel="Creating…" disabled={!packId || !!misfit} icon={<SiteIcon name="play" className="h-5 w-5" />}>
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
