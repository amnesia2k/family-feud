"use client";

import { createContext, use, type ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";
import type { PanelProps } from "./console-types.ts";

/** Stages where a ruling can be taken back; once the pot is awarded it is final. */
const UNDO_STAGES = ["faceoff", "playOrPass", "play", "steal"];

/** The undo strip for the current stage, handed to whichever ActionBar is on screen. */
export const UndoContext = createContext<ReactNode>(null);

/** Takes back the last ruling in this round. Gone once the pot is awarded. */
export function UndoStrip({ s, run }: PanelProps) {
  const last = s.undo?.at(-1);
  if (!last || !UNDO_STAGES.includes(s.stage)) return null;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-line pt-2 text-sm">
      <span className="min-w-0 truncate text-muted">
        Disputed? Last: <strong className="text-ink">{last.label}</strong>
      </span>
      <button type="button" className="pill !min-h-10 shrink-0" onClick={() => run({ type: "undo" })}>
        <SiteIcon name="back" /> Undo
      </button>
    </div>
  );
}

interface ActionBarProps {
  /** What is happening and what to do next, in one or two short lines. */
  hint?: ReactNode;
  /** Live numbers that belong next to the buttons (strikes, the pot). */
  status?: ReactNode;
  /** The next steps of the show; put the biggest one last so it lands under the thumb. */
  children?: ReactNode;
}

/**
 * The one fixed area for game controls (ui-revamp-plan §5, Console): it sticks
 * to the bottom of the screen so the next step of the show is always under the
 * host's thumb, with undo in reach.
 */
export function ActionBar({ hint, status, children }: ActionBarProps) {
  const undo = use(UndoContext);
  return (
    <section
      aria-label="Next step"
      className="sticky bottom-0 z-20 order-last -mx-3 flex flex-col gap-3 rounded-t-[var(--radius-sheet)] border-x-2 border-t-2 border-line bg-paper/95 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_color-mix(in_srgb,var(--color-ink)_12%,transparent)] backdrop-blur sm:mx-0 sm:px-4 lg:bottom-4 lg:rounded-[var(--radius-sheet)] lg:border-2 lg:pb-4"
    >
      {hint && (
        <div className="text-sm text-pretty sm:text-base">
          {hint}
        </div>
      )}
      {status}
      {children && <div className="flex flex-wrap gap-2 [&>*]:min-w-[8rem] [&>*]:flex-1">{children}</div>}
      {undo}
    </section>
  );
}
