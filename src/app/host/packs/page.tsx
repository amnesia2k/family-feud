"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useConfirm } from "@/components/confirm-dialog.tsx";
import { api } from "@/lib/client.ts";
import type { Pack } from "@/shared/types.ts";

interface PackSummary {
  id: string;
  name: string;
  builtIn: boolean;
  practice: boolean;
  playable: boolean;
  errors: number;
  updatedAt: number;
}

export default function PacksPage() {
  const router = useRouter();
  const [packs, setPacks] = useState<PackSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paste, setPaste] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, confirmDialog] = useConfirm();

  const load = () =>
    api<{ packs: PackSummary[] }>("/api/host/packs").then(
      (r) => setPacks(r.packs),
      (e: Error) => setError(e.message),
    );
  useEffect(() => {
    void load();
  }, []);

  async function create(body: unknown) {
    setError(null);
    try {
      const r = await api<{ pack: Pack }>("/api/host/packs", { method: "POST", body });
      router.push(`/host/packs/${r.pack.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function importText(text: string) {
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      setError("That is not valid JSON.");
      return;
    }
    await create({ kind: "import", json });
  }

  return (
    <main className="flex flex-col pb-16">
      <header className="surface-dark bg-royal px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-5 text-white">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-black">Question packs</h1>
          <Link href="/host" className="btn-secondary !min-h-11 text-sm">
            ← Host
          </Link>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 p-4">
      <p className="text-sm text-muted">Packs are private to this phone. A game freezes a copy of its pack when the room is created, so later edits never change a running game.</p>
      {error && <p className="rounded-xl border-2 border-strike bg-paper p-3 text-sm font-semibold text-strike">✕ {error}</p>}

      <div className="grid grid-cols-2 gap-3">
        <button className="btn-primary" onClick={() => create({ kind: "blank" })}>
          + New pack
        </button>
        <button className="btn-secondary" onClick={() => fileRef.current?.click()}>
          Import JSON file
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) await importText(await f.text());
            e.target.value = "";
          }}
        />
      </div>

      <ul className="flex flex-col gap-2">
        {packs?.map((p) => (
          <li key={p.id} className="card flex flex-wrap items-center justify-between gap-3 !p-3">
            <div className="min-w-0">
              <div className="font-display font-black break-words">{p.name}</div>
              <div className="text-sm">
                {p.playable ? <span className="font-semibold text-success">✓ Ready to play</span> : <span className="font-semibold text-strike">✕ {p.errors} issue{p.errors === 1 ? "" : "s"} to fix</span>}
                {p.builtIn && <span className="text-muted"> · built-in</span>}
                {p.practice && <span className="text-muted"> · practice counts</span>}
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              {p.builtIn ? (
                <>
                  <Link href={`/host/packs/${p.id}`} className="btn-secondary !min-h-11 text-sm">
                    View
                  </Link>
                  <button className="btn-secondary !min-h-11 text-sm" onClick={() => create({ kind: "copy", id: p.id })}>
                    Duplicate
                  </button>
                </>
              ) : (
                <>
                  <Link href={`/host/packs/${p.id}`} className="btn-secondary !min-h-11 text-sm">
                    Edit
                  </Link>
                  <button
                    className="btn-secondary !min-h-11 text-sm"
                    onClick={async () => {
                      const ok = await confirm({
                        title: `Delete “${p.name}”?`,
                        body: "The pack is removed from this phone. Games already using it keep their own copy.",
                        confirmLabel: "Delete",
                      });
                      if (!ok) return;
                      await api(`/api/host/packs/${p.id}`, { method: "DELETE" });
                      void load();
                    }}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      <details className="card">
        <summary className="cursor-pointer font-display font-black">Paste pack JSON</summary>
        <textarea aria-label="Pack JSON" className="input mt-3 h-40 font-mono text-sm" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder='{"name": "...", "main": [...], ...}' />
        <button className="btn-secondary mt-2 w-full" disabled={!paste.trim()} onClick={() => importText(paste)}>
          Import
        </button>
      </details>
      </div>
      {confirmDialog}
    </main>
  );
}
