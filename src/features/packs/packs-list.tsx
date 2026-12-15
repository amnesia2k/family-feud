"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { useRef } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { useConfirm } from "@/components/ui/confirm-dialog.tsx";
import { SiteIcon } from "@/components/site-icon";
import { Button, buttonClass } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { notify } from "@/components/toast.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { extractJsonObject } from "@/games/survey-says/ai-prompt.ts";
import { api } from "../../../convex/_generated/api";
import { AiPackHelper } from "@/features/packs/ai-pack-helper.tsx";
import { asPack, SURVEY_SAYS_ID, useSurveySaysPacks } from "@/features/packs/survey-says-packs.ts";

/** The host's Survey Says packs: make, import, duplicate and delete. */
export function PacksList() {
  const router = useRouter();
  const packs = useSurveySaysPacks();
  const createPack = useMutation(api.packs.create);
  const removePack = useMutation(api.packs.remove);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, confirmDialog] = useConfirm();

  async function create(from: Parameters<typeof createPack>[0]["from"]) {
    const copy = CREATE_COPY[from.kind];
    try {
      const r = await notify.promise(createPack({ gameId: SURVEY_SAYS_ID, from }), {
        loading: copy.loading,
        success: (res) => copy.success(asPack(res.pack).name),
        error: (e) => errorMessage(e, copy.error),
      });
      router.push(`/host/packs/${asPack(r.pack).id}`);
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
      <PageTitle
        eyebrow="Survey Says"
        title="Packs"
        subtitle="Your survey questions, saved to your account. A room keeps its own copy, so editing a pack never changes a game in progress."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <button
          className="group flex items-center gap-4 rounded-[var(--radius-sheet)] bg-brand p-5 text-left text-on-brand transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
          style={{ boxShadow: "0 6px 0 var(--color-brand-edge)" }}
          onClick={() => create({ kind: "blank" })}
        >
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-on-brand/15" aria-hidden="true">
            <SiteIcon name="plus" className="h-7 w-7" />
          </span>
          <span>
            <span className="block font-display text-xl font-bold">New pack</span>
            <span className="block text-sm opacity-85">Write your own questions, answers and survey counts.</span>
          </span>
        </button>
        <button
          className="group flex items-center gap-4 rounded-[var(--radius-sheet)] bg-accent p-5 text-left text-on-accent transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
          style={{ boxShadow: "0 6px 0 var(--color-accent-edge)" }}
          onClick={() => fileRef.current?.click()}
        >
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-on-accent/10" aria-hidden="true">
            <SiteIcon name="upload" className="h-7 w-7" />
          </span>
          <span>
            <span className="block font-display text-xl font-bold">Import JSON</span>
            <span className="block text-sm opacity-85">Load a pack file exported from here or written by an AI.</span>
          </span>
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

      <section className="flex flex-col gap-4" aria-labelledby="packs-heading">
        <h2 id="packs-heading" className="font-display text-2xl font-bold">
          Your packs
        </h2>
        {!packs && <LoadingScreen variant="inline" label="Loading your packs" />}
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {packs?.map((p) => (
            <li key={p.id} className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5">
              <div className="flex items-start gap-3">
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-[var(--radius-control)] ${p.builtIn ? "bg-accent-tint text-accent-edge" : "bg-brand-tint text-brand"}`} aria-hidden="true">
                  <SiteIcon name="book" className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-lg leading-tight font-bold break-words">{p.name}</h3>
                  <p className="text-sm text-muted">{p.detail.mainQuestions} main questions</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.playable ? (
                  <Chip tone="success" icon={<SiteIcon name="check" className="h-3.5 w-3.5" />}>
                    Ready to play
                  </Chip>
                ) : (
                  <Chip tone="strike" icon={<SiteIcon name="alert" className="h-3.5 w-3.5" />}>
                    {p.errors} issue{p.errors === 1 ? "" : "s"} to fix
                  </Chip>
                )}
                {p.builtIn && <Chip tone="accent">Built-in</Chip>}
                {p.detail.practice && <Chip>Practice counts</Chip>}
              </div>
              <div className="mt-auto flex flex-wrap gap-2 border-t-2 border-line pt-4">
                {p.builtIn ? (
                  <>
                    <Link href={`/host/packs/${p.id}`} className={buttonClass("secondary", "sm")}>
                      <SiteIcon name="eye" className="h-4 w-4" /> View
                    </Link>
                    <Button variant="ghost" size="sm" onClick={() => create({ kind: "copy", id: p.id })} icon={<SiteIcon name="copy" className="h-4 w-4" />}>
                      Duplicate
                    </Button>
                  </>
                ) : (
                  <>
                    <Link href={`/host/packs/${p.id}`} className={buttonClass("secondary", "sm")}>
                      <SiteIcon name="edit" className="h-4 w-4" /> Edit
                    </Link>
                    <Button variant="ghost" size="sm" className="!text-strike" onClick={() => remove(p.id, p.name)} icon={<SiteIcon name="trash" className="h-4 w-4" />}>
                      Delete
                    </Button>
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
