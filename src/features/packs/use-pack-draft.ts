"use client";

import { useRouter } from "next/navigation";
import { useConvex, useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { notify } from "@/components/toast.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { api } from "../../../convex/_generated/api";

/** What every game's pack has; the rest is the game's own. */
interface BasePack {
  id: string;
  name: string;
}

/** The game the draft belongs to, and how it decides a pack is ready to play. */
export interface DraftGame<P extends BasePack> {
  gameId: string;
  isPlayable: (pack: P) => boolean;
}

export type SaveState = { kind: "idle" } | { kind: "dirty" } | { kind: "saving" } | { kind: "saved"; playable: boolean } | { kind: "error"; message: string };

const SAVE_FAILED = "Couldn't save. Check the connection and try again.";

/**
 * The pack editor's local draft, for any game: loads the pack once, tracks
 * unsaved edits, saves on demand and duplicates built-in packs.
 */
export function usePackDraft<P extends BasePack>(id: string, { gameId, isPlayable }: DraftGame<P>) {
  const router = useRouter();
  const convex = useConvex();
  const savePack = useMutation(api.packs.save);
  const createPack = useMutation(api.packs.create);
  const [pack, setPack] = useState<P | null>(null);
  const [builtIn, setBuiltIn] = useState(false);
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [loadError, setLoadError] = useState<string | null>(null);

  // Loaded once, not subscribed: the editor holds a local draft, and a live
  // update must never overwrite edits the host hasn't saved yet.
  useEffect(() => {
    convex.query(api.packs.get, { id, gameId }).then(
      (r) => {
        setPack(r.pack as P);
        setBuiltIn(r.builtIn);
      },
      (e: unknown) => setLoadError(errorMessage(e, "Couldn't load this pack.")),
    );
  }, [convex, id, gameId]);

  const dirty = save.kind === "dirty" || save.kind === "error";

  // Warn before leaving the page with edits that aren't saved.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  /** Applies an edit to the draft. Built-in packs are read-only, so edits are ignored. */
  function update(fn: (p: P) => P) {
    if (builtIn) return;
    setPack((p) => (p ? fn(p) : p));
    setSave({ kind: "dirty" });
  }

  async function saveDraft() {
    if (!pack) return;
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
    } catch (e) {
      setSave({ kind: "error", message: errorMessage(e, SAVE_FAILED) });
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

  return { pack, builtIn, save, dirty, loadError, update, saveDraft, duplicate };
}
