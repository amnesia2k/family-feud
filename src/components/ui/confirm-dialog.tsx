"use client";

// In-app replacement for window.confirm().
//
//   const [confirm, confirmDialog] = useConfirm();
//   if (!(await confirm({ title: "Delete pack?", confirmLabel: "Delete" }))) return;
//   ...
//   return <>{...}{confirmDialog}</>;
//
// Uses a native <dialog> opened with showModal(), so focus is trapped, the
// page behind is inert, Escape cancels, and focus returns to the button that
// opened it. It renders into document.body so a disabled <fieldset> around
// the caller can't disable the dialog's own buttons.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";

export interface ConfirmOptions {
  title: string;
  body?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" for destructive or irreversible actions. */
  tone?: "danger" | "primary";
}

type Request = ConfirmOptions & { resolve: (ok: boolean) => void };

export function useConfirm() {
  const [request, setRequest] = useState<Request | null>(null);

  const confirm = (opts: ConfirmOptions) =>
    new Promise<boolean>((resolve) => {
      setRequest((prev) => {
        prev?.resolve(false);
        return { ...opts, resolve };
      });
    });

  const settle = (ok: boolean) => {
    request?.resolve(ok);
    setRequest(null);
  };

  const dialog = request ? createPortal(<ConfirmDialog request={request} onSettle={settle} />, document.body) : null;
  return [confirm, dialog] as const;
}

function ConfirmDialog({ request, onSettle }: { request: Request; onSettle: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const bodyId = useId();
  const danger = (request.tone ?? "danger") === "danger";

  useEffect(() => {
    const d = ref.current;
    if (!d || d.open) return;
    d.showModal();
    // Motion can't reach ::backdrop, so fade it with the Web Animations API.
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.animate({ opacity: [0, 1] }, { duration: 160, easing: "ease-out", pseudoElement: "::backdrop" });
    }
  }, []);

  function finish(ok: boolean) {
    // close() first so the browser hands focus back to the opener.
    ref.current?.close();
    onSettle(ok);
  }

  return (
    <motion.dialog
      ref={ref}
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
      aria-labelledby={titleId}
      aria-describedby={request.body ? bodyId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        finish(false);
      }}
      // A click that lands on the <dialog> itself (not its panel) is the backdrop.
      onClick={(e) => e.target === e.currentTarget && finish(false)}
      className="m-auto w-[min(28rem,calc(100%-2rem))] overflow-visible bg-transparent p-0 text-ink backdrop:bg-stage/70"
    >
      <div className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-line bg-paper p-5 shadow-[0_4px_0_var(--color-line)]">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-xl font-black ${
              danger ? "bg-strike text-white" : "bg-brand text-on-brand"
            }`}
          >
            {danger ? "!" : "?"}
          </span>
          <div className="flex min-w-0 flex-col gap-1 pt-1">
            <h2 id={titleId} className="font-display text-xl leading-tight font-black">
              {request.title}
            </h2>
            {request.body && (
              <div id={bodyId} className="text-muted">
                {request.body}
              </div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {/* Cancel takes initial focus so Enter never confirms by accident. */}
          <button type="button" autoFocus className="btn-secondary" onClick={() => finish(false)}>
            {request.cancelLabel ?? "Cancel"}
          </button>
          <button type="button" className={danger ? "btn-danger" : "btn-primary"} onClick={() => finish(true)}>
            {request.confirmLabel ?? "Confirm"}
          </button>
        </div>
      </div>
    </motion.dialog>
  );
}
