"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { useState, useSyncExternalStore } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { RulesEditor } from "@/components/rules-editor.tsx";
import { Select } from "@/components/select.tsx";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { DEFAULT_RULES, type GameRules, packFitsRules, parseRules } from "@/shared/rules.ts";
import { api } from "../../../convex/_generated/api";

/** The moderator's last-used rules, remembered on this device. */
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

export default function HostHome() {
  const router = useRouter();
  const rooms = useQuery(api.rooms.mine);
  const packs = useQuery(api.packs.list);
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


  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await notify.promise(createRoom({ packId, prize, rules }), {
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

  const selected = packs?.find((p) => p.id === packId);
  const misfit = selected ? packFitsRules(selected.mainQuestions, rules) : null;

  return (
    <AppShell>
      <PageTitle
        title="Host a game"
        subtitle="Pick a question pack, open a room, and put the board on screen."
        actions={
          <>
            <Link href="/host/packs" className="pill">
              <SiteIcon name="book" /> Question packs
            </Link>
            <Link href="/how-to-play" className="pill pill-brand">
              <SiteIcon name="help" /> How to play
            </Link>
          </>
        }
      />


      <form onSubmit={create} className="panel panel-warm flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <span className="panel-icon" aria-hidden="true">
            <SiteIcon name="play" />
          </span>
          <div>
            <h2>New game</h2>
            <p className="text-muted">Teams name themselves when they scan the QR code on the board.</p>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="pack">
            Question pack
          </label>
          <Select
            id="pack"
            value={packId}
            onChange={setChosenPack}
            placeholder={packs ? "No packs yet" : "Loading packs…"}
            disabled={!packs}
            options={(packs ?? []).map((p) => ({
              value: p.id,
              label: p.name,
              badge: p.builtIn ? "Built-in" : undefined,
              hint: !p.playable ? `${p.errors} issue${p.errors === 1 ? "" : "s"} to fix` : p.practice ? "Practice counts" : undefined,
              disabled: !p.playable,
            }))}
          />
          {selected?.practice && <p className="mt-2 text-sm text-muted">Practice counts: written for rehearsal, not from a real survey.</p>}
        </div>
        <div>
          <label className="label" htmlFor="prize">
            Fast Money prize (optional)
          </label>
          <input id="prize" className="input" value={prize} onChange={(e) => setPrize(e.target.value)} placeholder="Bragging rights" maxLength={80} />
        </div>
        <RulesEditor value={rules} onChange={setRules} packQuestions={selected?.mainQuestions} />
        <button className="btn-primary w-full text-lg" disabled={busy || !packId || !!misfit}>
          <SiteIcon name="play" className="h-5 w-5" />
          {busy ? "Creating…" : "Create room"}
        </button>
      </form>

      {rooms && rooms.length > 0 && (
        <section className="panel flex flex-col gap-3">
          <h2>Your rooms</h2>
          {rooms.map((r) => (
            <Link
              key={r.id}
              href={`/host/${r.id}`}
              className="flex min-h-14 items-center justify-between gap-3 rounded-[10px] border border-line p-3 transition-colors hover:border-brand hover:bg-surface-tint"
            >
              <span className="min-w-0">
                <span className="badge-accent mr-2 font-mono">{r.code}</span>
                <span className="font-display font-semibold">
                  {r.teams[0]} vs {r.teams[1]}
                </span>
                <span className="mt-1 block text-sm text-muted">
                  {r.packName} · {r.stage} · {r.scores[0]}–{r.scores[1]}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 font-display font-semibold text-brand">
                Resume <SiteIcon name="arrow" className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </section>
      )}

    </AppShell>
  );
}
