"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { RulesEditor } from "@/components/rules-editor.tsx";
import { Select } from "@/components/select.tsx";
import { SiteIcon } from "@/components/site-icon";
import { api } from "@/lib/client.ts";
import { DEFAULT_RULES, type GameRules, packFitsRules, parseRules } from "@/shared/rules.ts";

/** The moderator's last-used rules, remembered on this device. */
const RULES_KEY = "ff:last-rules";

interface PackSummary {
  id: string;
  name: string;
  builtIn: boolean;
  practice: boolean;
  playable: boolean;
  errors: number;
  mainQuestions: number;
}
interface RoomSummary {
  id: string;
  code: string;
  stage: string;
  teams: [string, string];
  scores: [number, number];
  packName: string;
  updatedAt: number;
}

function savedRules(): GameRules | null {
  try {
    const raw = localStorage.getItem(RULES_KEY);
    const parsed = raw ? parseRules(JSON.parse(raw)) : null;
    return parsed && "rules" in parsed ? parsed.rules : null;
  } catch {
    return null; // storage unavailable or old data: keep the defaults
  }
}

export default function HostHome() {
  const router = useRouter();
  const [session, setSession] = useState<{ rooms: RoomSummary[]; packs: PackSummary[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [packId, setPackId] = useState("");
  const [prize, setPrize] = useState("");
  const [busy, setBusy] = useState(false);
  const [recover, setRecover] = useState({ code: "", recoveryCode: "" });
  const [rules, setRules] = useState<GameRules>(DEFAULT_RULES);

  useEffect(() => {
    api<{ rooms: RoomSummary[]; packs: PackSummary[] }>("/api/host/session").then(
      (s) => {
        setSession(s);
        setPackId((p) => p || s.packs.find((x) => x.playable)?.id || "");
        const saved = savedRules();
        if (saved) setRules(saved);
      },
      (e: Error) => setError(e.message),
    );
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ roomId: string; code: string; recoveryCode: string }>("/api/host/rooms", {
        method: "POST",
        body: { packId, prize, rules },
      });
      try {
        localStorage.setItem(RULES_KEY, JSON.stringify(rules));
      } catch {
        /* storage unavailable */
      }
      try {
        sessionStorage.setItem(`recovery:${r.roomId}`, r.recoveryCode);
      } catch {
        /* storage unavailable: the console still works */
      }
      router.push(`/host/${r.roomId}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  async function doRecover(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const r = await api<{ roomId: string }>("/api/host/recover", { method: "POST", body: recover });
      router.push(`/host/${r.roomId}`);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const selected = session?.packs.find((p) => p.id === packId);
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
            <Link href="/how-to-play" className="pill pill-blue">
              <SiteIcon name="help" /> How to play
            </Link>
          </>
        }
      />

      {error && (
        <p className="alert-error" role="alert">
          <SiteIcon name="alert" /> {error}
        </p>
      )}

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
            onChange={setPackId}
            placeholder={session ? "No packs yet" : "Loading packs…"}
            disabled={!session}
            options={(session?.packs ?? []).map((p) => ({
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

      {session && session.rooms.length > 0 && (
        <section className="panel flex flex-col gap-3">
          <h2>Your rooms</h2>
          {session.rooms.map((r) => (
            <Link
              key={r.id}
              href={`/host/${r.id}`}
              className="flex min-h-14 items-center justify-between gap-3 rounded-[10px] border border-line p-3 transition-colors hover:border-royal hover:bg-sky-tint"
            >
              <span className="min-w-0">
                <span className="badge-gold mr-2 font-mono">{r.code}</span>
                <span className="font-display font-semibold">
                  {r.teams[0]} vs {r.teams[1]}
                </span>
                <span className="mt-1 block text-sm text-muted">
                  {r.packName} · {r.stage} · {r.scores[0]}–{r.scores[1]}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 font-display font-semibold text-royal">
                Resume <SiteIcon name="arrow" className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </section>
      )}

      <form onSubmit={doRecover} className="panel flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <span className="panel-icon panel-icon-gold" aria-hidden="true">
            <SiteIcon name="key" />
          </span>
          <div>
            <h2 className="panel-heading-sm">Recover a room on this phone</h2>
            <p className="text-sm text-muted">Lost the moderator phone? Enter the room code and the recovery code shown when the room was created.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input className="input uppercase" aria-label="Room code" placeholder="Room code" value={recover.code} onChange={(e) => setRecover({ ...recover, code: e.target.value })} />
          <input
            className="input uppercase"
            aria-label="Recovery code"
            placeholder="Recovery code"
            value={recover.recoveryCode}
            onChange={(e) => setRecover({ ...recover, recoveryCode: e.target.value })}
          />
        </div>
        <button className="btn-secondary" disabled={!recover.code || !recover.recoveryCode}>
          Recover
        </button>
      </form>
    </AppShell>
  );
}
