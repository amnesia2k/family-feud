"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { useRef, useState } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { Button, buttonClass } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { useConfirm } from "@/components/ui/confirm-dialog.tsx";
import { EmptyState } from "@/components/ui/empty-state.tsx";
import { FilterTabs, type FilterOption } from "@/components/ui/filter-tabs.tsx";
import { Select } from "@/components/ui/select.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { errorMessage } from "@/features/game/to-ack.ts";
import { newPackHref } from "@/features/packs/use-pack-draft.ts";
import { GAMES, type GameInfo } from "@/features/games/catalog.ts";
import { PACK_GAME_IDS, packToolsFor } from "@/games/client-registry.tsx";
import type { PackSummary } from "@/platform/game-plugin.ts";
import { api } from "../../../convex/_generated/api";
import { extractJsonObject } from "@/platform/extract-json.ts";

const ALL = "all";

/** The games that take packs, with their names and colours from the catalogue. */
const PACK_GAMES: GameInfo[] = PACK_GAME_IDS.flatMap((id) => GAMES.filter((g) => g.id === id));

/**
 * Every pack the host can use, across all games. The filter narrows the list;
 * "Make a pack for" picks the game a new, imported or AI-written pack is for,
 * and its builder and AI prompt follow that game.
 */
export function PacksList() {
  const router = useRouter();
  const packs = useQuery(api.packs.listAll) as PackSummary[] | undefined;
  const createPack = useMutation(api.packs.create);
  const removePack = useMutation(api.packs.remove);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, confirmDialog] = useConfirm();
  const [filter, setFilter] = useState<string>(ALL);
  const [makeFor, setMakeFor] = useState<string>(PACK_GAMES[0]?.id ?? "");
  const tools = packToolsFor(makeFor);
  const makeForName = gameName(makeFor);

  // Looking at one game's packs means you're likely making one for it too.
  function pickFilter(value: string) {
    setFilter(value);
    if (value !== ALL) setMakeFor(value);
  }

  // A blank pack isn't made here: "New pack" opens the builder, which creates it on Create.
  async function create(from: { kind: "copy"; id: string } | { kind: "import"; json: unknown }) {
    const copy = CREATE_COPY[from.kind];
    try {
      const r = await notify.promise(createPack({ gameId: makeFor, from }), {
        loading: copy.loading,
        success: (res) => copy.success(nameOf(res.pack)),
        error: (e) => errorMessage(e, copy.error),
      });
      router.push(`/host/packs/${idOf(r.pack)}`);
    } catch {
      // The toast already explains it.
    }
  }

  async function duplicate(p: PackSummary) {
    try {
      const r = await notify.promise(createPack({ gameId: p.gameId, from: { kind: "copy", id: p.id } }), {
        loading: CREATE_COPY.copy.loading,
        success: (res) => CREATE_COPY.copy.success(nameOf(res.pack)),
        error: (e) => errorMessage(e, CREATE_COPY.copy.error),
      });
      router.push(`/host/packs/${idOf(r.pack)}`);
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

  const filterOptions: FilterOption<string>[] = [
    { value: ALL, label: "All games", count: packs?.length },
    ...PACK_GAMES.map((g) => ({ value: g.id, label: g.name, count: packs?.filter((p) => p.gameId === g.id).length })),
  ];
  const shown = packs?.filter((p) => filter === ALL || p.gameId === filter);

  return (
    <AppShell>
      <PageTitle title="Packs" subtitle="Question packs for every game, saved to your account. A room keeps its own copy, so editing a pack never changes a game in progress." />

      <section className="flex flex-col gap-4" aria-labelledby="make-heading">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 id="make-heading" className="font-display text-2xl font-bold">
            Make a pack for
          </h2>
          <div className="w-full sm:w-60">
            <Select
              id="make-for"
              aria-label="Game to make a pack for"
              value={makeFor}
              options={PACK_GAMES.map((g) => ({ value: g.id, label: g.name }))}
              onChange={setMakeFor}
            />
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
          <button
            className="group flex items-center gap-4 rounded-[var(--radius-sheet)] bg-brand p-5 text-left text-on-brand transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
            style={{ boxShadow: "0 6px 0 var(--color-brand-edge)" }}
            // Opens an empty builder; the pack is only created when the host presses Create there.
            onClick={() => router.push(newPackHref(makeFor))}
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-on-brand/15" aria-hidden="true">
              <SiteIcon name="plus" className="h-7 w-7" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-xl font-bold">New {makeForName} pack</span>
              <span className="block text-sm">{tools?.newPackHint}</span>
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
            <span className="min-w-0">
              <span className="block font-display text-xl font-bold">Import JSON</span>
              <span className="block text-sm">Load a {makeForName} pack exported from here or written by an AI.</span>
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

        {/* Keyed by game, so switching games starts the AI form over with that game's options. */}
        {tools && <tools.AiHelper key={makeFor} onImport={importText} />}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="packs-heading">
        <h2 id="packs-heading" className="font-display text-2xl font-bold">
          Your packs
        </h2>
        <FilterTabs label="Show packs for" options={filterOptions} value={filter} onChange={pickFilter} />
        {!shown && <LoadingScreen variant="inline" label="Loading your packs" />}
        {shown?.length === 0 && <EmptyState icon="book" title="No packs here yet" body="Make one above: start blank, import a file, or let an AI write it." />}
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown?.map((p) => (
            <PackCard key={p.id} pack={p} showGame={filter === ALL} onDuplicate={() => duplicate(p)} onDelete={() => remove(p.id, p.name)} />
          ))}
        </ul>
      </section>

      {confirmDialog}
    </AppShell>
  );
}

function PackCard({ pack: p, showGame, onDuplicate, onDelete }: { pack: PackSummary; showGame: boolean; onDuplicate: () => void; onDelete: () => void }) {
  const facts = packToolsFor(p.gameId)?.describe(p.detail);
  const game = GAMES.find((g) => g.id === p.gameId);
  const team = game ? TEAM_STYLE[game.slot] : null;
  return (
    <li className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5">
      <div className="flex items-start gap-3">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-[var(--radius-control)] ${team ? team.fill : "bg-brand-tint text-brand"}`} aria-hidden="true">
          {team ? <TeamShape shape={team.shape} className="h-6 w-6" /> : <SiteIcon name="book" className="h-6 w-6" />}
        </span>
        <div className="min-w-0">
          {showGame && game && <p className="font-display text-xs font-bold tracking-wide text-muted uppercase">{game.name}</p>}
          <h3 className="font-display text-lg leading-tight font-bold break-words">{p.name}</h3>
          {facts && <p className="text-sm text-muted">{facts.summary}</p>}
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
        {facts?.tags.map((t) => (
          <Chip key={t}>{t}</Chip>
        ))}
      </div>
      <div className="mt-auto flex flex-wrap gap-2 border-t-2 border-line pt-4">
        {p.builtIn ? (
          <>
            <Link href={`/host/packs/${p.id}`} className={buttonClass("secondary", "sm")}>
              <SiteIcon name="eye" className="h-4 w-4" /> View
            </Link>
            <Button variant="ghost" size="sm" onClick={onDuplicate} icon={<SiteIcon name="copy" className="h-4 w-4" />}>
              Duplicate
            </Button>
          </>
        ) : (
          <>
            <Link href={`/host/packs/${p.id}`} className={buttonClass("secondary", "sm")}>
              <SiteIcon name="edit" className="h-4 w-4" /> Edit
            </Link>
            <Button variant="ghost" size="sm" className="!text-strike" onClick={onDelete} icon={<SiteIcon name="trash" className="h-4 w-4" />}>
              Delete
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

function gameName(id: string): string {
  return GAMES.find((g) => g.id === id)?.name ?? "game";
}

/** Every game's pack has an id and a name; the rest is the game's own. */
const idOf = (pack: unknown) => (pack as { id: string }).id;
const nameOf = (pack: unknown) => (pack as { name: string }).name;

/** Toast wording for each way of making a pack. */
const CREATE_COPY = {
  copy: { loading: "Duplicating…", success: (name: string) => `${name} created`, error: "Couldn't duplicate the pack. Try again." },
  import: { loading: "Importing the pack…", success: (name: string) => `${name} imported`, error: "Couldn't import that pack. Check the file and try again." },
} as const;
