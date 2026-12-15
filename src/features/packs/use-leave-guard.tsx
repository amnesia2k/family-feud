"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useConfirm } from "@/components/ui/confirm-dialog.tsx";
import { setBackHandler } from "@/features/navigation/back-gate.tsx";

/**
 * Asks before leaving a pack builder. `unsaved` changes the wording: with
 * unsaved work the host is warned it will be lost; without, it's a quick
 * "are you done?". The App Router has no "block navigation" hook, so this
 * covers the three ways out itself:
 *
 * - links (sidebar, "All packs", …): a capture-phase click listener runs
 *   before next/link's handler and holds the click until the host answers;
 * - the browser's or phone's Back button: the root layout's back gate
 *   (features/navigation/back-gate.tsx) holds it before the router sees it;
 *   this puts the builder's history entry back and only goes back for real
 *   if the host confirms;
 * - reloading, closing the tab or typing an address: the browser's own
 *   "leave site?" prompt (it can't be replaced with ours).
 *
 * Returns the dialog element to render.
 */
interface LeaveGuardOptions {
  /** Ask at all (off for read-only packs and while saving). */
  active: boolean;
  /** There are edits that leaving would lose. */
  unsaved: boolean;
  /** Saves the draft for "Save draft and leave"; resolves false if it didn't save (the host stays). */
  saveDraft: () => Promise<boolean>;
}

export function useLeaveGuard({ active, unsaved, saveDraft }: LeaveGuardOptions) {
  const router = useRouter();
  const [, dialog, choose] = useConfirm();
  // Read inside the listeners, so they see the latest without re-registering.
  const activeRef = useRef(active);
  const unsavedRef = useRef(unsaved);
  const chooseRef = useRef(choose);
  const saveRef = useRef(saveDraft);
  useEffect(() => {
    activeRef.current = active;
    unsavedRef.current = unsaved;
    chooseRef.current = choose;
    saveRef.current = saveDraft;
  });

  useEffect(() => {
    /** True when the host chose to go: straight away, or once the draft has saved. */
    async function ask(): Promise<boolean> {
      if (!unsavedRef.current) {
        const choice = await chooseRef.current({ title: "Leave the pack builder?", body: "Everything is saved. You can come back to this pack from Packs.", confirmLabel: "Leave", cancelLabel: "Stay", tone: "primary" });
        return choice === "confirm";
      }
      const choice = await chooseRef.current({
        title: "Leave without saving?",
        body: "Your changes to this pack aren't saved yet. Save them as a draft to finish later, or leave and lose them.",
        confirmLabel: "Leave",
        alternateLabel: "Save draft",
        cancelLabel: "Keep editing",
        tone: "danger",
      });
      if (choice === "alternate") return saveRef.current();
      return choice === "confirm";
    }
    // The builder's own history entry, to put back when Back is cancelled.
    const here = { url: location.href, state: history.state as unknown };
    let leaving = false;

    function onClick(e: MouseEvent) {
      if (!activeRef.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const to = new URL(link.href, location.href);
      // Other sites go through beforeunload; a link to this same page leaves nothing.
      if (to.origin !== location.origin || (to.pathname === location.pathname && to.search === location.search)) return;
      e.preventDefault();
      e.stopPropagation();
      void ask().then((ok) => ok && router.push(`${to.pathname}${to.search}${to.hash}`));
    }

    function onBack(): boolean {
      if (leaving || !activeRef.current) return false;
      // The browser has already moved to the previous entry: put the builder's back on top while the host decides.
      history.pushState(here.state, "", here.url);
      void ask().then((ok) => {
        if (!ok) return;
        leaving = true;
        history.back();
      });
      return true;
    }

    // The browser's own prompt is only worth it when something would be lost.
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (activeRef.current && unsavedRef.current) e.preventDefault();
    }

    document.addEventListener("click", onClick, true);
    const releaseBack = setBackHandler(onBack);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("click", onClick, true);
      releaseBack();
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [router]);

  return dialog;
}
