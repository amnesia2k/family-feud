"use client";

import { useReverification, useSession } from "@clerk/nextjs";
import { motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PasswordInput } from "@/components/password-input.tsx";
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
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [factor, setFactor] = useState<Factor | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  // Start Clerk's check and pick how to answer it: the password if the host
  // has one, otherwise a code to their email (Google-only accounts).
  useEffect(() => {
    if (!session) return;
    let live = true;
    void (async () => {
      try {
        const verification = await session.startVerification({ level: request.level ?? "first_factor" });
        const factors = verification.supportedFirstFactors ?? [];
        if (factors.some((f) => f.strategy === "password")) {
          if (live) setFactor({ kind: "password" });
          return;
        }
        const email = factors.find((f) => f.strategy === "email_code");
        if (email && "emailAddressId" in email) {
          await session.prepareFirstFactorVerification({ strategy: "email_code", emailAddressId: email.emailAddressId });
          if (live) setFactor({ kind: "email_code", sentTo: email.safeIdentifier ?? "your email" });
          return;
        }
        if (live) setError("We couldn't find a way to confirm it's you. Sign out and back in, then try again.");
      } catch (e) {
        if (live) setError(clerkMessage(e, "Couldn't start the check. Try again."));
      }
    })();
    return () => {
      live = false;
    };
  }, [session, request.level]);

  function close(confirmed: boolean) {
    ref.current?.close();
    if (confirmed) request.complete();
    else request.cancel();
    onDone();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !factor) return;
    setBusy(true);
    setError(null);
    try {
      const result =
        factor.kind === "password"
          ? await session.attemptFirstFactorVerification({ strategy: "password", password: value })
          : await session.attemptFirstFactorVerification({ strategy: "email_code", code: value.trim() });
      if (result.status === "complete") close(true);
      else setError("This account needs a second sign-in step, which this page can't do yet.");
    } catch (err) {
      setError(clerkMessage(err, factor.kind === "password" ? "That password didn't work." : "That code didn't work."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.dialog
      ref={ref}
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        close(false);
      }}
      className="m-auto w-[min(28rem,calc(100%-2rem))] overflow-visible bg-transparent p-0 text-ink backdrop:bg-stage/70"
    >
      <form onSubmit={submit} className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-line bg-paper p-5 shadow-[0_4px_0_var(--color-line)]">
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="font-display text-xl leading-tight font-black">
            Confirm it&apos;s you
          </h2>
          <p className="text-muted">
            {factor?.kind === "email_code"
              ? `We sent a code to ${factor.sentTo}. Enter it to continue.`
              : "Enter your password to make this change."}
          </p>
        </div>
        {error && (
          <p role="alert" className="alert-error">
            {error}
          </p>
        )}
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
    </motion.dialog>
  );
}
