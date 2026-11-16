"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Select } from "@/components/select.tsx";
import { api } from "@/lib/client.ts";

interface PackSummary {
  id: string;
  name: string;
  builtIn: boolean;
  practice: boolean;
  playable: boolean;
  errors: number;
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

export default function HostHome() {
  const router = useRouter();
  const [session, setSession] = useState<{ rooms: RoomSummary[]; packs: PackSummary[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [packId, setPackId] = useState("");
  const [prize, setPrize] = useState("");
  const [busy, setBusy] = useState(false);
  const [recover, setRecover] = useState({ code: "", recoveryCode: "" });

  useEffect(() => {
    api<{ rooms: RoomSummary[]; packs: PackSummary[] }>("/api/host/session").then(
      (s) => {
        setSession(s);
        setPackId((p) => p || s.packs.find((x) => x.playable)?.id || "");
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
        body: { packId, prize },
      });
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

  return (
    <main className="flex flex-col pb-[env(safe-area-inset-bottom)]">
      <header className="surface-dark bg-royal px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-5 text-white">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <Link href="/" className="font-display text-2xl font-black">
            Family Feud
          </Link>
          <Link href="/host/packs" className="btn-secondary !min-h-11 text-sm">
            ✎ Question packs
          </Link>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 p-4">

      {error && <p className="rounded-xl border-2 border-strike bg-paper p-3 text-sm font-semibold text-strike">✕ {error}</p>}

      <form onSubmit={create} className="card flex flex-col gap-4">
        <h1 className="font-display text-2xl font-black">New game</h1>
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
          {selected?.practice && <p className="mt-1 text-sm text-muted">ⓘ Practice counts: written for rehearsal, not from a real survey.</p>}
        </div>
        <p className="rounded-xl bg-sky-tint p-3 text-sm">ⓘ Teams name themselves when they scan the QR code on the board.</p>
        <div>
          <label className="label" htmlFor="prize">
            Fast Money prize (optional)
          </label>
          <input id="prize" className="input" value={prize} onChange={(e) => setPrize(e.target.value)} placeholder="Bragging rights" maxLength={80} />
        </div>
        <button className="btn-primary w-full text-lg" disabled={busy || !packId}>
          {busy ? "Creating…" : "Create room"}
        </button>
      </form>

      {session && session.rooms.length > 0 && (
        <section className="card flex flex-col gap-2">
          <h2 className="font-display text-xl font-black">Your rooms</h2>
          {session.rooms.map((r) => (
            <Link key={r.id} href={`/host/${r.id}`} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border-2 border-line p-3 hover:border-royal">
              <span>
                <span className="font-display font-black text-royal">{r.code}</span> · {r.teams[0]} vs {r.teams[1]}
                <span className="block text-sm text-muted">
                  {r.packName} · {r.stage} · {r.scores[0]}–{r.scores[1]}
                </span>
              </span>
              <span className="shrink-0 font-semibold text-royal">Resume →</span>
            </Link>
          ))}
        </section>
      )}

      <form onSubmit={doRecover} className="card flex flex-col gap-3">
        <h2 className="font-display text-xl font-black">Recover a room on this phone</h2>
        <p className="text-sm text-muted">Lost the moderator phone? Enter the room code and the recovery code shown when the room was created.</p>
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
      </div>
    </main>
  );
}
