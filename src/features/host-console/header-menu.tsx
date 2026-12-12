"use client";

import Link from "next/link";
import { useState } from "react";
import { useConfirm } from "@/components/ui/confirm-dialog.tsx";
import { SiteIcon } from "@/components/site-icon";
import type { PanelProps } from "./console-types.ts";

/** The header's "more" menu: the TV board, host tools, your games, and ending the game. */
export function HeaderMenu({ s, run }: PanelProps) {
  const [confirm, confirmDialog] = useConfirm();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      {confirmDialog}
      <button type="button" className="mode-toggle" aria-label="More options" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <SiteIcon name="more" />
      </button>
      {open && (
        <>
          <button type="button" className="fixed inset-0 z-30 cursor-default" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div
            role="menu"
            className="absolute right-0 z-40 mt-2 flex w-64 flex-col rounded-[var(--radius-panel)] border-2 border-line bg-paper p-1.5 shadow-[0_16px_40px_color-mix(in_srgb,var(--color-ink)_18%,transparent)]"
          >
            <a role="menuitem" href={`/display/${s.roomId}`} target="_blank" rel="noopener" className="menu-item" onClick={() => setOpen(false)}>
              <SiteIcon name="tv" /> Open TV board
            </a>
            <a role="menuitem" href="#tools" className="menu-item" onClick={() => setOpen(false)}>
              <SiteIcon name="edit" /> Host tools
            </a>
            <Link role="menuitem" href="/host" className="menu-item">
              <SiteIcon name="home" /> Your games
            </Link>
            {s.stage !== "final" && (
              <button
                role="menuitem"
                type="button"
                className="menu-item !text-strike"
                onClick={async () => {
                  setOpen(false);
                  const ok = await confirm({
                    title: "End the game now?",
                    body: "The current scores become final on the board and both phones. Play can't resume.",
                    confirmLabel: "End game",
                    cancelLabel: "Keep playing",
                  });
                  if (ok) void run({ type: "endGame" });
                }}
              >
                <SiteIcon name="close" /> End game
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
