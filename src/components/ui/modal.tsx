"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";

export type ModalSize = "md" | "lg";

const WIDTH: Record<ModalSize, string> = {
  md: "w-[min(36rem,calc(100%-2rem))]",
  lg: "w-[min(64rem,calc(100%-2rem))]",
};

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** A short line under the title. */
  eyebrow?: string;
  size?: ModalSize;
  children: ReactNode;
}

/**
 * A large panel over the page: rules, details, anything too long for a
 * confirm. A native <dialog> opened with showModal(), so focus is trapped,
 * the page behind is inert, Escape closes it and focus returns to the opener.
 *
 * The <dialog> is always in the HTML, closed until `open`, so long content
 * (a game's rules) is still in the server-rendered page for search engines.
 */
export function Modal({ open, onClose, title, eyebrow, size = "lg", children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // Motion can't reach ::backdrop, so fade both with the Web Animations API.
        d.animate({ opacity: [0, 1] }, { duration: 160, easing: "ease-out", pseudoElement: "::backdrop" });
        d.animate({ opacity: [0, 1], transform: ["translateY(12px)", "none"] }, { duration: 200, easing: "ease-out" });
      }
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Escape: let the parent close it, so `open` stays the one source of truth.
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // A click that lands on the <dialog> itself (not its panel) is the backdrop.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`m-auto max-h-[min(92dvh,60rem)] overflow-hidden rounded-[var(--radius-sheet)] border-2 border-line bg-canvas p-0 text-ink shadow-[0_6px_0_var(--color-line)] backdrop:bg-stage/70 ${WIDTH[size]}`}
    >
      <div className="flex max-h-[min(92dvh,60rem)] flex-col">
        <header className="flex items-start justify-between gap-4 border-b-2 border-line bg-paper px-5 py-4 sm:px-7">
          <div className="min-w-0">
            {eyebrow && <p className="font-display text-sm font-bold text-brand">{eyebrow}</p>}
            <h2 id={titleId} className="font-display text-2xl leading-tight font-bold sm:text-3xl">
              {title}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="btn-secondary !min-h-11 !w-11 shrink-0 !p-0" aria-label="Close">
            <SiteIcon name="close" className="h-5 w-5" />
          </button>
        </header>
        <div className="overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">{children}</div>
      </div>
    </dialog>
  );
}
