"use client";

import { useReverification, useSession } from "@clerk/nextjs";
import { motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PasswordInput } from "@/components/password-input.tsx";
import { notify } from "@/components/toast.tsx";
import { clerkMessage } from "@/features/auth/clerk-error.ts";

type ReverifyOptions = NonNullable<Parameters<typeof useReverification>[1]>;
/** What Clerk hands over when a change needs the host to confirm it's them. */
export type ReverifyRequest = Parameters<NonNullable<ReverifyOptions["onNeedsReverification"]>>[0];
export type OnNeedsReverification = (request: ReverifyRequest) => void;

/**
 * Clerk asks a host to confirm it's them (password or email code) before
 * sensitive changes: password, emails, linked accounts. Its default prompt is
 * a prebuilt Clerk modal, which this app doesn't use, so pass
 * `onNeedsReverification` to `useReverification` and render `dialog`.
 */
export function useReverifyPrompt() {
  const [request, setRequest] = useState<ReverifyRequest | null>(null);
  const dialog = request ? createPortal(<ReverifyDialog request={request} onDone={() => setRequest(null)} />, document.body) : null;
  return { onNeedsReverification: setRequest as OnNeedsReverification, dialog };
}

type Factor = { kind: "password" } | { kind: "email_code"; sentTo: string };

function ReverifyDialog({ request, onDone }: { request: ReverifyRequest; onDone: () => void }) {
  const { session } = useSession();
  const titleId = useId();
  const [factor, setFactor] = useState<Factor | null>(null);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  // Start Clerk's check once and pick how to answer it: the password if the
  // host has one, otherwise a code to their email (Google-only accounts).
  // Once only: each Clerk call hands back a new `session` object, so keying
  // on it restarted the check in a loop until Clerk rate-limited us. The ref
  // also covers React's dev-mode double effect.
  const started = useRef(false);
  useEffect(() => {
    if (!session || started.current) return;
    started.current = true;
    void (async () => {
      try {
        const verification = await session.startVerification({ level: request.level ?? "first_factor" });
        const factors = verification.supportedFirstFactors ?? [];
        if (factors.some((f) => f.strategy === "password")) {
          setFactor({ kind: "password" });
          return;
        }
        const email = factors.find((f) => f.strategy === "email_code");
        if (email && "emailAddressId" in email) {
          await session.prepareFirstFactorVerification({ strategy: "email_code", emailAddressId: email.emailAddressId });
          setFactor({ kind: "email_code", sentTo: email.safeIdentifier ?? "your email" });
          return;
        }
        notify.error("Couldn't confirm it's you", { description: "Sign out and back in, then try again." });
        close(false);
      } catch (e) {
        notify.error(clerkMessage(e, "Couldn't start the check. Try again."));
        close(false);
      }
    })();
    // close() only reads the request, which is fixed for this dialog's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, request.level]);

  function close(confirmed: boolean) {
    if (confirmed) request.complete();
    else request.cancel();
    onDone();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !factor) return;
    if (!value.trim()) {
      notify.error(factor.kind === "password" ? "Enter your password" : "Enter the code from your email");
      return;
    }
    setBusy(true);
    try {
      const result =
        factor.kind === "password"
          ? await session.attemptFirstFactorVerification({ strategy: "password", password: value })
          : await session.attemptFirstFactorVerification({ strategy: "email_code", code: value.trim() });
      if (result.status === "complete") close(true);
      else notify.warning("This account needs a second sign-in step, which this page can't do yet.");
    } catch (err) {
      notify.error(clerkMessage(err, factor.kind === "password" ? "That password didn't work." : "That code didn't work."));
    } finally {
      setBusy(false);
    }
  }

  return (
    // A fixed overlay rather than a modal <dialog>: a modal sits in the
    // browser's top layer, which would hide our toasts behind its backdrop.
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-stage/70 p-4"
      onKeyDown={(e) => {
        if (e.key === "Escape") close(false);
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={{ opacity: 0, y: 8, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.16, ease: "easeOut" }}
        className="w-[min(28rem,100%)] text-ink"
      >
        <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-line bg-paper p-5 shadow-[0_4px_0_var(--color-line)]">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="font-display text-xl leading-tight font-black">
              Confirm it&apos;s you
            </h2>
            <p className="text-muted">
              {!factor
                ? "Getting things ready…"
                : factor.kind === "email_code"
                  ? `We sent a code to ${factor.sentTo}. Enter it to continue.`
                  : "Enter your password to make this change."}
            </p>
          </div>
          {factor?.kind === "password" && (
            <PasswordInput aria-label="Password" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="current-password" autoFocus required />
          )}
          {factor?.kind === "email_code" && (
            <input
              className="input tracking-[0.3em]"
              aria-label="Code"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoComplete="one-time-code"
              inputMode="numeric"
              autoFocus
              required
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn-secondary" onClick={() => close(false)}>
              Cancel
            </button>
            <button className="btn-primary" disabled={busy || !factor || !value}>
              {busy ? "Checking…" : "Continue"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
