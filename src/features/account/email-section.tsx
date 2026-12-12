"use client";

import { useReverification } from "@clerk/nextjs";
import type { EmailAddressResource, UserResource } from "@clerk/nextjs/types";
import { useState } from "react";
import { useConfirm } from "@/components/confirm-dialog.tsx";
import { clerkMessage, wasCancelled } from "./clerk-error.ts";
import { SectionStatus, type Status } from "./section-status.tsx";
import type { OnNeedsReverification } from "./use-reverify.tsx";

/**
 * The host's email addresses. A new one must be confirmed with a code before
 * it can become the main address; the main one is where codes and resets go.
 */
export function EmailSection({ user, onNeedsReverification }: { user: UserResource; onNeedsReverification: OnNeedsReverification }) {
  const [newEmail, setNewEmail] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [makePrimary, setMakePrimary] = useState(true);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, confirmDialog] = useConfirm();

  const addEmail = useReverification((email: string) => user.createEmailAddress({ email }), { onNeedsReverification });
  const setPrimary = useReverification((id: string) => user.update({ primaryEmailAddressId: id }), { onNeedsReverification });
  const removeEmail = useReverification((address: EmailAddressResource) => address.destroy(), { onNeedsReverification });

  const pending = user.emailAddresses.find((a) => a.id === pendingId) ?? null;

  /** Run one Clerk call with the section's busy flag and error handling. */
  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true);
    setStatus(null);
    try {
      await action();
    } catch (err) {
      if (!wasCancelled(err)) setStatus({ ok: false, message: clerkMessage(err, failure) });
    } finally {
      setBusy(false);
    }
  }

  function startVerifying(address: EmailAddressResource) {
    return run(async () => {
      await address.prepareVerification({ strategy: "email_code" });
      setPendingId(address.id);
      setCode("");
    }, "Couldn't send the code. Try again.");
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    return run(async () => {
      const address = await addEmail(newEmail.trim());
      await address.prepareVerification({ strategy: "email_code" });
      setPendingId(address.id);
      setNewEmail("");
      setCode("");
    }, "Couldn't add that email. Try again.");
  }

  function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!pending) return;
    return run(async () => {
      const verified = await pending.attemptVerification({ code: code.trim() });
      if (makePrimary) await setPrimary(verified.id);
      setPendingId(null);
      setStatus({ ok: true, message: makePrimary ? `${verified.emailAddress} is now your main email.` : `${verified.emailAddress} is confirmed.` });
    }, "That code didn't work.");
  }

  async function remove(address: EmailAddressResource) {
    const ok = await confirm({ title: `Remove ${address.emailAddress}?`, body: "You won't be able to sign in with it.", confirmLabel: "Remove" });
    if (ok) await run(() => removeEmail(address), "Couldn't remove that email. Try again.");
  }

  return (
    <section className="panel flex flex-col gap-4">
      <h2 className="panel-heading-sm">Email</h2>
      <ul className="flex flex-col gap-2">
        {user.emailAddresses.map((address) => {
          const primary = address.id === user.primaryEmailAddressId;
          const verified = address.verification?.status === "verified";
          return (
            <li key={address.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-line p-3">
              <span className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="truncate font-medium">{address.emailAddress}</span>
                {primary && <span className="badge-gold">Main</span>}
                {!verified && <span className="text-sm text-strike">Not confirmed</span>}
              </span>
              {!primary && (
                <span className="flex gap-2">
                  {verified ? (
                    <button type="button" className="pill" disabled={busy} onClick={() => run(() => setPrimary(address.id).then(() => {}), "Couldn't change your main email.")}>
                      Make main
                    </button>
                  ) : (
                    <button type="button" className="pill" disabled={busy} onClick={() => startVerifying(address)}>
                      Confirm
                    </button>
                  )}
                  <button type="button" className="pill" disabled={busy} onClick={() => remove(address)}>
                    Remove
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {pending ? (
        <form onSubmit={verify} className="flex flex-col gap-3">
          <p className="text-muted">We sent a code to {pending.emailAddress}.</p>
          <div>
            <label className="label" htmlFor="email-code">
              Code
            </label>
            <input id="email-code" className="input tracking-[0.3em]" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" required />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={makePrimary} onChange={(e) => setMakePrimary(e.target.checked)} />
            Make this my main email
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" disabled={busy || !code.trim()}>
              Confirm email
            </button>
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => setPendingId(null)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="new-email">
              Add an email
            </label>
            <input id="new-email" type="email" className="input" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} autoComplete="email" required />
          </div>
          <button className="btn-secondary" disabled={busy || !newEmail.trim()}>
            Send code
          </button>
        </form>
      )}
      <SectionStatus status={status} />
      {confirmDialog}
    </section>
  );
}
