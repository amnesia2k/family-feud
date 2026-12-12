"use client";

// App toasts: sonner does the stacking, swiping, timing and screen-reader
// announcements; the card itself is ours, so it matches the rest of the UI.
//
//   notify.success("Pack saved");
//   notify.error("Couldn't save", { description: "Check the connection." });
//   notify.info("Room code copied", { action: { label: "Undo", onClick: undo } });
//   await notify.promise(save(), { loading: "Saving…", success: "Saved", error: "Couldn't save" });
//
// Call `notify`, never sonner's `toast` directly, so every toast looks the same.

import type { ReactNode } from "react";
import { toast as sonner, Toaster } from "sonner";
import { SiteIcon } from "./site-icon";

export type ToastTone = "success" | "error" | "info" | "warning" | "loading";

/**
 * How long each kind stays up. Errors and warnings stay longer because they
 * usually need reading; a loading toast waits until it's replaced.
 */
const DURATION_MS: Record<ToastTone, number> = {
  success: 4000,
  info: 5000,
  warning: 6000,
  error: 7000,
  loading: Number.POSITIVE_INFINITY,
};

const ICON: Record<Exclude<ToastTone, "loading">, string> = {
  success: "check",
  error: "close",
  info: "info",
  warning: "alert",
};

export interface ToastOptions {
  /** A second line under the title. */
  description?: ReactNode;
  /** One button in the toast; it dismisses the toast after running. */
  action?: { label: string; onClick: () => void };
  /** Override the default time on screen, in milliseconds. */
  duration?: number;
  /** Reuse an ID to replace a toast in place (how `promise` turns loading into done). */
  id?: string | number;
}

function show(tone: ToastTone, title: ReactNode, options: ToastOptions = {}) {
  const duration = options.duration ?? DURATION_MS[tone];
  return sonner.custom((id) => <ToastCard id={id} tone={tone} title={title} description={options.description} action={options.action} duration={duration} />, {
    id: options.id,
    duration,
    dismissible: tone !== "loading",
  });
}

type Message<T> = ReactNode | ((value: T) => ReactNode);
const resolve = <T,>(message: Message<T>, value: T) => (typeof message === "function" ? message(value) : message);

export const notify = {
  success: (title: ReactNode, options?: ToastOptions) => show("success", title, options),
  error: (title: ReactNode, options?: ToastOptions) => show("error", title, options),
  info: (title: ReactNode, options?: ToastOptions) => show("info", title, options),
  warning: (title: ReactNode, options?: ToastOptions) => show("warning", title, options),
  loading: (title: ReactNode, options?: ToastOptions) => show("loading", title, options),
  /**
   * One toast for an async job: a spinner while it runs, then success or
   * error in the same spot. Returns the original promise, so the caller still
   * gets the result (and its rejection).
   */
  promise<T>(promise: Promise<T>, messages: { loading: ReactNode; success: Message<T>; error: Message<unknown> }): Promise<T> {
    const id = show("loading", messages.loading);
    promise.then(
      (value) => show("success", resolve(messages.success, value), { id }),
      (error: unknown) => show("error", resolve(messages.error, error), { id }),
    );
    return promise;
  },
  dismiss: (id?: string | number) => sonner.dismiss(id),
};

function ToastCard({
  id,
  tone,
  title,
  description,
  action,
  duration,
}: {
  id: string | number;
  tone: ToastTone;
  title: ReactNode;
  description?: ReactNode;
  action?: ToastOptions["action"];
  duration: number;
}) {
  return (
    <div className="app-toast" data-tone={tone}>
      <span className="app-toast-icon" aria-hidden="true">
        {tone === "loading" ? <span className="app-toast-spinner" /> : <SiteIcon name={ICON[tone]} />}
      </span>
      <div className="app-toast-body">
        <p className="app-toast-title">{title}</p>
        {description && <div className="app-toast-desc">{description}</div>}
        {action && (
          <button
            type="button"
            className="app-toast-action"
            onClick={() => {
              action.onClick();
              sonner.dismiss(id);
            }}
          >
            {action.label}
          </button>
        )}
      </div>
      {tone !== "loading" && (
        <button type="button" className="app-toast-close" aria-label="Dismiss" onClick={() => sonner.dismiss(id)}>
          <SiteIcon name="close" />
        </button>
      )}
      {/* Shows the time left; pauses with sonner's own timer while hovered. */}
      {Number.isFinite(duration) && <span className="app-toast-timer" style={{ animationDuration: `${duration}ms` }} />}
    </div>
  );
}

/** Mounted once in the root layout. Top centre, clear of phone notches and keyboards. */
export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      visibleToasts={4}
      gap={10}
      offset={{ top: "max(16px, env(safe-area-inset-top))" }}
      mobileOffset={{ top: "max(12px, env(safe-area-inset-top))", left: "12px", right: "12px" }}
      toastOptions={{ unstyled: true }}
    />
  );
}
