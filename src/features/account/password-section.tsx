"use client";

import { useReverification } from "@clerk/nextjs";
import type { UserResource } from "@clerk/nextjs/types";
import { useState } from "react";
import { PasswordInput } from "@/components/password-input.tsx";
import { MIN_PASSWORD_LENGTH } from "@/features/auth/password-rules.ts";
import { clerkMessage, wasCancelled } from "./clerk-error.ts";
import { SectionStatus, type Status } from "./section-status.tsx";
import type { OnNeedsReverification } from "./use-reverify.tsx";

/**
 * Change the password, or set one for a host who signed up with Google (so
 * they can also sign in with email or username).
 */
export function PasswordSection({ user, onNeedsReverification }: { user: UserResource; onNeedsReverification: OnNeedsReverification }) {
  const hasPassword = user.passwordEnabled;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const updatePassword = useReverification((params: Parameters<UserResource["updatePassword"]>[0]) => user.updatePassword(params), { onNeedsReverification });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (next !== confirm) {
      setStatus({ ok: false, message: "The new passwords don't match." });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      await updatePassword({ newPassword: next, currentPassword: hasPassword ? current : undefined, signOutOfOtherSessions: signOutOthers });
      setCurrent("");
      setNext("");
      setConfirm("");
      setStatus({ ok: true, message: hasPassword ? "Password changed." : "Password set. You can now sign in with it too." });
    } catch (err) {
      if (!wasCancelled(err)) setStatus({ ok: false, message: clerkMessage(err, "Couldn't change your password. Try again.") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="panel flex flex-col gap-4">
      <div>
        <h2 className="panel-heading-sm">{hasPassword ? "Password" : "Set a password"}</h2>
        {!hasPassword && <p className="text-muted">You sign in with Google. Add a password to also sign in with your email or username.</p>}
      </div>
      {hasPassword && (
        <div>
          <label className="label" htmlFor="current-password">
            Current password
          </label>
          <PasswordInput id="current-password" className="input" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
        </div>
      )}
      <div className="auth-field-row">
        <div>
          <label className="label" htmlFor="new-password">
            New password
          </label>
          <PasswordInput
            id="new-password"
            className="input"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="confirm-new-password">
            Confirm new password
          </label>
          <PasswordInput id="confirm-new-password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
        </div>
      </div>
      <p className="-mt-2 text-sm text-muted">At least {MIN_PASSWORD_LENGTH} characters.</p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={signOutOthers} onChange={(e) => setSignOutOthers(e.target.checked)} />
        Sign out of every other device
      </label>
      <SectionStatus status={status} />
      <button className="btn-primary self-start" disabled={busy}>
        {busy ? "Saving…" : hasPassword ? "Change password" : "Set password"}
      </button>
    </form>
  );
}
