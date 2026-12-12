"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { useRef } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { useConfirm } from "@/components/confirm-dialog.tsx";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { extractJsonObject } from "@/shared/ai-prompt.ts";
import { api } from "../../../../convex/_generated/api";
import { AiPackHelper } from "./ai-pack-helper.tsx";

export default function PacksPage() {
  const router = useRouter();
  const packs = useQuery(api.packs.list);
  const createPack = useMutation(api.packs.create);
  const removePack = useMutation(api.packs.remove);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, confirmDialog] = useConfirm();

  async function create(from: Parameters<typeof createPack>[0]["from"]) {
    const copy = CREATE_COPY[from.kind];
    try {
      const r = await notify.promise(createPack({ from }), {
        loading: copy.loading,
        success: (res) => copy.success(res.pack.name),
        error: (e) => errorMessage(e, copy.error),
      });
      router.push(`/host/packs/${r.pack.id}`);
    } catch {
      // The toast already explains it.
    }
  }

  async function importText(text: string) {
    let json: unknown;
    try {
      json = JSON.parse(extractJsonObject(text));
    } catch {
      notify.error("That isn't valid JSON", { description: "Paste the whole reply, from the first { to the last }." });
      return;
    }
    await create({ kind: "import", json });
  }

  async function remove(id: string, name: string) {
    const ok = await confirm({
      title: `Delete “${name}”?`,
      body: "The pack is removed from your account. Games already using it keep their own copy.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    await notify
      .promise(removePack({ id }), { loading: `Deleting ${name}…`, success: `${name} deleted`, error: (e) => errorMessage(e, "Couldn't delete the pack. Try again.") })
      .catch(() => {});
  }

  return (
    <AppShell>
      <PageTitle title="Question packs" subtitle="Packs are saved to your host account. A game freezes a copy when its room is created, so later edits never change a running game." />

      <div className="grid gap-4 sm:grid-cols-2">
        <button className="choice-card choice-card-brand" onClick={() => create({ kind: "blank" })}>
          <span className="panel-icon" aria-hidden="true">
            <SiteIcon name="plus" />
          </span>
          <span className="panel-heading">New pack</span>
          <span className="text-muted">Write your own questions, answers, and survey counts.</span>
        </button>
        <button className="choice-card choice-card-accent" onClick={() => fileRef.current?.click()}>
          <span className="panel-icon panel-icon-accent" aria-hidden="true">
            <SiteIcon name="upload" />
          </span>
          <span className="panel-heading">Import JSON</span>
          <span className="text-muted">Load a pack file exported from this app or written by an AI.</span>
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

      <AiPackHelper onImport={importText} />

      <section className="flex flex-col gap-3" aria-labelledby="packs-heading">
        <h2 id="packs-heading" className="font-display text-2xl font-bold">
          Your packs
        </h2>
        {!packs && <LoadingScreen variant="inline" label="Loading your packs" />}
        <ul className="flex flex-col gap-3">
          {packs?.map((p) => (
            <li key={p.id} className="panel flex flex-wrap items-center justify-between gap-3 !p-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${p.builtIn ? "bg-accent-tint text-accent-edge" : "bg-brand-tint text-brand"}`} aria-hidden="true">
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
                    {p.builtIn && <span className="badge-accent">Built-in</span>}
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
                      onClick={() => remove(p.id, p.name)}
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

      {confirmDialog}
    </AppShell>
  );
}

/** Toast wording for each way of making a pack. */
const CREATE_COPY = {
  blank: { loading: "Creating a new pack…", success: () => "New pack created", error: "Couldn't create the pack. Check the connection and try again." },
  copy: { loading: "Duplicating…", success: (name: string) => `${name} created`, error: "Couldn't duplicate the pack. Try again." },
  import: { loading: "Importing the pack…", success: (name: string) => `${name} imported`, error: "Couldn't import that pack. Check the file and try again." },
} as const;
