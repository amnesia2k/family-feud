"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { GameRulesButton } from "@/features/how-to-play/game-rules-button.tsx";
import { GUESS_THE_WORD_ID } from "@/games/guess-the-word/plugin.ts";
import { DEFAULT_PASSES, DEFAULT_ROUNDS, DEFAULT_SECONDS, DEFAULT_TEAMS, MAX_ROUNDS, MAX_TEAMS, MIN_ROUNDS, MIN_TEAMS, type Mode, type WordPackDetail } from "@/games/guess-the-word/types.ts";
import type { PackSummary } from "@/platform/game-plugin.ts";
import { api } from "../../../convex/_generated/api";
import { PackPreviewButton } from "./pack-preview.tsx";
import { Step, SummaryRow } from "./setup-parts.tsx";

const MODES: { value: Mode; title: string; hint: string }[] = [
  { value: "describe", title: "Describe", hint: "Talk around the word without saying it." },
  { value: "charades", title: "Charades", hint: "Act it out. No talking, no mouthing." },
];
/** Seconds per turn a host can pick. */
const SECONDS_CHOICES = [30, DEFAULT_SECONDS, 90] as const;
const SECONDS_HINT: Record<(typeof SECONDS_CHOICES)[number], string> = { 30: "Quick", 60: "Standard", 90: "Relaxed" };
/** Passes per turn a host can pick; null is no limit. */
const PASS_CHOICES: { value: number | null; label: string }[] = [
  { value: 0, label: "None" },
  { value: 1, label: "1" },
  { value: DEFAULT_PASSES, label: String(DEFAULT_PASSES) },
  { value: null, label: "No limit" },
];
const TEAM_COUNTS = Array.from({ length: MAX_TEAMS - MIN_TEAMS + 1 }, (_, i) => MIN_TEAMS + i);
const ROUND_COUNTS = Array.from({ length: MAX_ROUNDS - MIN_ROUNDS + 1 }, (_, i) => MIN_ROUNDS + i);

/** Guess the Word setup: pick a word pack, a mode and how the turns run, then open the room. */
export function GuessTheWordSetup() {
  const router = useRouter();
  // The server re-parses every pack with the word format, so the detail cast is safe.
  const packs = useQuery(api.packs.list, { gameId: GUESS_THE_WORD_ID }) as PackSummary<WordPackDetail>[] | undefined;
  const createRoom = useMutation(api.rooms.create);
  const [chosenPack, setChosenPack] = useState("");
  const [mode, setMode] = useState<Mode>("describe");
  const [teams, setTeams] = useState(DEFAULT_TEAMS);
  const [seconds, setSeconds] = useState<number>(DEFAULT_SECONDS);
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);
  const [passes, setPasses] = useState<number | null>(DEFAULT_PASSES);
  const [busy, setBusy] = useState(false);
  // Until the host picks one, preselect the first pack that can start a game.
  const packId = chosenPack || packs?.find((p) => p.playable)?.id || "";
  const selected = packs?.find((p) => p.id === packId);
  const turns = teams * rounds;

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await notify.promise(createRoom({ gameId: GUESS_THE_WORD_ID, packId, settings: { mode, teams, seconds, rounds, passes }, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }), {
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
            <h1 className="font-display text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Guess the Word</h1>
            <p className="mt-2 max-w-2xl text-lg text-pretty text-muted">Pick the words, describe or act, and how long each turn runs. The word only ever shows on the clue giver&apos;s phone.</p>
          </div>
          <GameRulesButton gameId={GUESS_THE_WORD_ID} className="flex items-center gap-1.5 font-display font-bold text-brand hover:underline">
            <SiteIcon name="help" className="h-5 w-5" /> How to play
          </GameRulesButton>
        </div>
      </header>

      <form onSubmit={create} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Step number={1} title="Choose the words" hint="Built-in packs are ready to go. Make your own on the Packs page.">
            {packs === undefined ? (
              <SkeletonGrid count={2} label="Loading word packs" />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Word pack">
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
                        <Chip>{p.detail.words} words</Chip>
                        {p.builtIn && <Chip tone="brand">Built-in</Chip>}
                        {!p.playable && (
                          <Chip tone="strike">
                            {p.errors} issue{p.errors === 1 ? "" : "s"} to fix
                          </Chip>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {selected && (
              <div className="flex justify-end">
                <PackPreviewButton gameId={GUESS_THE_WORD_ID} packId={selected.id} packName={selected.name} />
              </div>
            )}
          </Step>

          <Step number={2} title="How clues are given" hint="The same words work both ways.">
            <ChoiceGrid label="Mode" columns="sm:grid-cols-2" options={MODES.map((m) => ({ key: m.value, on: m.value === mode, onPick: () => setMode(m.value), title: m.title, hint: m.hint }))} />
          </Step>

          <Step number={3} title="Teams and turns" hint="Phones are dealt into teams as they join. Every team plays once a round.">
            <div className="flex flex-col gap-5">
              <PillGroup label="Teams" options={TEAM_COUNTS.map((n) => ({ key: String(n), label: String(n), on: n === teams, onPick: () => setTeams(n) }))} />
              <PillGroup label="Rounds" options={ROUND_COUNTS.map((n) => ({ key: String(n), label: String(n), on: n === rounds, onPick: () => setRounds(n) }))} />
              <ChoiceGrid
                label="Time per turn"
                columns="grid-cols-3"
                options={SECONDS_CHOICES.map((s) => ({ key: String(s), on: s === seconds, onPick: () => setSeconds(s), title: `${s}s`, hint: SECONDS_HINT[s] }))}
              />
              <PillGroup label="Passes per turn" options={PASS_CHOICES.map((c) => ({ key: String(c.value), label: c.label, on: c.value === passes, onPick: () => setPasses(c.value) }))} />
            </div>
          </Step>
        </div>

        <aside className="flex flex-col gap-4 rounded-[var(--radius-sheet)] bg-scene p-6 text-on-scene lg:sticky lg:top-8" style={{ boxShadow: "0 6px 0 var(--color-scene-screen)" }} aria-label="Game summary">
          <h2 className="font-display text-xl font-bold">Tonight&apos;s game</h2>
          <dl className="flex flex-col gap-3 text-sm">
            <SummaryRow label="Words">{selected ? `${selected.name} (${selected.detail.words})` : "Pick a pack"}</SummaryRow>
            <SummaryRow label="Mode">{mode === "charades" ? "Charades: act it out" : "Describe: talk around it"}</SummaryRow>
            <SummaryRow label="Turns">
              {teams} teams × {rounds} round{rounds === 1 ? "" : "s"} = {turns} turns of {seconds} seconds
            </SummaryRow>
            <SummaryRow label="Passes">{passes === null ? "No limit" : passes === 0 ? "No passing" : `${passes} a turn`}</SummaryRow>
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

interface Choice {
  key: string;
  on: boolean;
  onPick: () => void;
}

/** Big cards with a title and a hint, one picked. */
function ChoiceGrid({ label, columns, options }: { label: string; columns: string; options: (Choice & { title: string; hint: string })[] }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="label">{label}</p>
      <div className={`grid gap-3 ${columns}`} role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={o.on}
            onClick={o.onPick}
            className={`flex flex-col items-start gap-0.5 rounded-[var(--radius-control)] border-2 p-3 text-left transition-colors ${o.on ? "border-brand bg-brand-wash" : "border-line bg-paper hover:border-brand/50"}`}
          >
            <span className="font-display text-lg font-bold">{o.title}</span>
            <span className="text-sm text-muted">{o.hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** A row of small pills, one picked. */
function PillGroup({ label, options }: { label: string; options: (Choice & { label: string })[] }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="label">{label}</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={o.on}
            onClick={o.onPick}
            className={`flex min-h-11 min-w-11 items-center justify-center rounded-full border-2 px-4 font-display font-bold transition-colors ${o.on ? "border-brand bg-brand text-on-brand" : "border-line bg-paper hover:border-brand/50"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
