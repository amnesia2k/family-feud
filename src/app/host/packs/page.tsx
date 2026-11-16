"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { useConfirm } from "@/components/confirm-dialog.tsx";
import { SiteIcon } from "@/components/site-icon";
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
    <AppShell>
      <PageTitle title="Question packs" subtitle="Packs live on this phone. A game freezes a copy when its room is created, so later edits never change a running game." />
      {error && (
        <p className="alert-error" role="alert">
          <SiteIcon name="alert" /> {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <button className="choice-card choice-card-blue" onClick={() => create({ kind: "blank" })}>
          <span className="panel-icon" aria-hidden="true">
            <SiteIcon name="plus" />
          </span>
          <span className="panel-heading">New pack</span>
          <span className="text-muted">Write your own questions, answers, and survey counts.</span>
        </button>
        <button className="choice-card choice-card-gold" onClick={() => fileRef.current?.click()}>
          <span className="panel-icon panel-icon-gold" aria-hidden="true">
            <SiteIcon name="upload" />
          </span>
          <span className="panel-heading">Import JSON</span>
          <span className="text-muted">Load a pack file exported from this app.</span>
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

      <section className="flex flex-col gap-3" aria-labelledby="packs-heading">
        <h2 id="packs-heading" className="font-display text-2xl font-bold">
          Your packs
        </h2>
        {!packs && !error && <p className="text-muted">Loading packs…</p>}
        <ul className="flex flex-col gap-3">
          {packs?.map((p) => (
            <li key={p.id} className="panel flex flex-wrap items-center justify-between gap-3 !p-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${p.builtIn ? "bg-gold-tint text-gold-edge" : "bg-royal-tint text-royal"}`} aria-hidden="true">
                  <SiteIcon name="book" className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="font-display text-lg font-semibold break-words">{p.name}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    {p.playable ? (
                      <span className="inline-flex items-center gap-1 font-medium text-success">
                        <SiteIcon name="check" className="h-4 w-4" /> Ready to play
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-strike">
                        <SiteIcon name="alert" className="h-4 w-4" /> {p.errors} issue{p.errors === 1 ? "" : "s"} to fix
                      </span>
                    )}
                    {p.builtIn && <span className="badge-gold">Built-in</span>}
                    {p.practice && <span className="text-muted">Practice counts</span>}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                {p.builtIn ? (
                  <>
                    <Link href={`/host/packs/${p.id}`} className="pill">
                      <SiteIcon name="eye" /> View
                    </Link>
                    <button className="pill" onClick={() => create({ kind: "copy", id: p.id })}>
                      <SiteIcon name="copy" /> Duplicate
                    </button>
                  </>
                ) : (
                  <>
                    <Link href={`/host/packs/${p.id}`} className="pill">
                      <SiteIcon name="edit" /> Edit
                    </Link>
                    <button
                      className="pill pill-danger"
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
                      <SiteIcon name="trash" /> Delete
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <details className="panel">
        <summary className="cursor-pointer font-display text-lg font-semibold">Paste pack JSON</summary>
        <textarea aria-label="Pack JSON" className="input mt-3 h-40 font-mono text-sm" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder='{"name": "...", "main": [...], ...}' />
        <button className="btn-secondary mt-3 w-full" disabled={!paste.trim()} onClick={() => importText(paste)}>
          Import
        </button>
      </details>
      {confirmDialog}
    </AppShell>
  );
}
