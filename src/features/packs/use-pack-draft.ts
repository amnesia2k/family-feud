"use client";

import { useRouter } from "next/navigation";
import { useConvex, useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { notify } from "@/components/toast.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { api } from "../../../convex/_generated/api";
import { useLeaveGuard } from "./use-leave-guard.tsx";

/** What every game's pack has; the rest is the game's own. */
interface BasePack {
  id: string;
  name: string;
}

/** The game the draft belongs to, how it decides a pack is ready to play, and its empty pack. */
export interface DraftGame<P extends BasePack> {
  gameId: string;
  isPlayable: (pack: P) => boolean;
  blank: () => P;
}

/** The builder's address for a pack that doesn't exist yet: /host/packs/new?game=… */
export const NEW_PACK_ID = "new";

export function newPackHref(gameId: string): string {
  return `/host/packs/${NEW_PACK_ID}?game=${encodeURIComponent(gameId)}`;
}

export type SaveState = { kind: "idle" } | { kind: "dirty" } | { kind: "saving" } | { kind: "saved"; playable: boolean } | { kind: "error"; message: string };

const SAVE_FAILED = "Couldn't save. Check the connection and try again.";

/**
 * The pack editor's local draft, for any game: loads the pack once, tracks
 * unsaved edits, saves on demand and duplicates built-in packs. With the id
 * NEW_PACK_ID it starts from the game's empty pack and creates it on the
 * first save, so opening "New pack" and walking away creates nothing.
 */
export function usePackDraft<P extends BasePack>(id: string, { gameId, isPlayable, blank }: DraftGame<P>) {
  const router = useRouter();
  const convex = useConvex();
  const savePack = useMutation(api.packs.save);
  const createPack = useMutation(api.packs.create);
  const isNew = id === NEW_PACK_ID;
  // A new pack's draft starts at once; one that exists is fetched below.
  const [pack, setPack] = useState<P | null>(() => (isNew ? blank() : null));
  const [builtIn, setBuiltIn] = useState(false);
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [loadError, setLoadError] = useState<string | null>(null);

  // Loaded once, not subscribed: the editor holds a local draft, and a live
  // update must never overwrite edits the host hasn't saved yet.
  useEffect(() => {
    if (isNew) return;
    convex.query(api.packs.get, { id, gameId }).then(
      (r) => {
        setPack(r.pack as P);
        setBuiltIn(r.builtIn);
      },
      (e: unknown) => setLoadError(errorMessage(e, "Couldn't load this pack.")),
    );
  }, [convex, id, gameId, isNew]);

  const dirty = save.kind === "dirty" || save.kind === "error";

  // Ask before leaving any builder the host can edit (links or Back); reload or close only warns
  // when edits aren't saved. Read-only built-in packs don't ask.
  const leaveDialog = useLeaveGuard({ active: !builtIn && save.kind !== "saving", unsaved: dirty });

  /** Applies an edit to the draft. Built-in packs are read-only, so edits are ignored. */
  function update(fn: (p: P) => P) {
    if (builtIn) return;
    setPack((p) => (p ? fn(p) : p));
    setSave({ kind: "dirty" });
  }

  /**
   * Creates the pack. "draft" reopens the builder on its new id so the host
   * keeps editing; "done" goes back to the Packs page.
   */
  async function createFromDraft(draft: P, then: "draft" | "done"): Promise<boolean> {
    setSave({ kind: "saving" });
    try {
      const r = await notify.promise(createPack({ gameId, from: { kind: "draft", pack: draft } }), {
        loading: "Creating your pack…",
        success: (res) => (isPlayable(res.pack as P) ? `${(res.pack as P).name} created` : `${(res.pack as P).name} created. Fix the issues before playing.`),
        error: (e) => errorMessage(e, SAVE_FAILED),
      });
      const saved = r.pack as P;
      setSave({ kind: "saved", playable: isPlayable(saved) });
      // Now it has a real id: the builder reopens on it, so later saves update this pack.
      if (then === "draft") router.replace(`/host/packs/${saved.id}`);
      else router.push("/host/packs");
      return true;
    } catch (e) {
      setSave({ kind: "error", message: errorMessage(e, SAVE_FAILED) });
      return false;
    }
  }

  /** A new pack's "Create pack": creates it and goes back to Packs. */
  async function createAndFinish(): Promise<boolean> {
    return pack ? createFromDraft(pack, "done") : false;
  }

  /** Saves the draft, issues and all (a new pack is created as a draft). Resolves whether it saved. */
  async function saveDraft(): Promise<boolean> {
    if (!pack) return false;
    if (isNew) return createFromDraft(pack, "draft");
    setSave({ kind: "saving" });
    try {
      const r = await notify.promise(savePack({ id: pack.id, pack }), {
        loading: "Saving…",
        success: (res) => (isPlayable(res.pack as P) ? `${(res.pack as P).name} saved` : `Draft saved. Fix the issues before playing.`),
        error: (e) => errorMessage(e, SAVE_FAILED),
      });
      const saved = r.pack as P;
      setPack(saved);
      setSave({ kind: "saved", playable: isPlayable(saved) });
      return true;
    } catch (e) {
      setSave({ kind: "error", message: errorMessage(e, SAVE_FAILED) });
      return false;
    }
  }

  async function duplicate() {
    if (!pack) return;
    try {
      const r = await notify.promise(createPack({ gameId, from: { kind: "copy", id: pack.id } }), {
        loading: "Duplicating…",
        success: (res) => `${(res.pack as P).name} created`,
        error: (e) => errorMessage(e, "Couldn't duplicate the pack. Try again."),
      });
      router.push(`/host/packs/${(r.pack as P).id}`);
    } catch {
      // The toast already explains it.
    }
  }

  return { pack, builtIn, isNew, save, dirty, loadError, update, saveDraft, createAndFinish, duplicate, leaveDialog };
}
