"use client";

import { useReverification } from "@clerk/nextjs";
import type { EmailAddressResource, UserResource } from "@clerk/nextjs/types";
import { useState } from "react";
import { useConfirm } from "@/components/ui/confirm-dialog.tsx";
import type { OnNeedsReverification } from "./use-reverify.tsx";
import { checkFilled } from "@/features/auth/form-checks.ts";
import { withToast } from "./with-toast.ts";

/**
 * The host's email addresses. A new one must be confirmed with a code before
 * it can become the main address; the main one is where codes and resets go.
 */
export function EmailSection({ user, onNeedsReverification }: { user: UserResource; onNeedsReverification: OnNeedsReverification }) {
  const [newEmail, setNewEmail] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [makePrimary, setMakePrimary] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirm, confirmDialog] = useConfirm();

  const addEmail = useReverification((email: string) => user.createEmailAddress({ email }), { onNeedsReverification });
  const setPrimary = useReverification((id: string) => user.update({ primaryEmailAddressId: id }), { onNeedsReverification });
  const removeEmail = useReverification((address: EmailAddressResource) => address.destroy(), { onNeedsReverification });

  const pending = user.emailAddresses.find((a) => a.id === pendingId) ?? null;

  /** One Clerk call with the section's busy flag and a toast. */
  async function run<T>(action: () => Promise<T>, copy: Parameters<typeof withToast<T>>[1]) {
    setBusy(true);
    const value = await withToast(action, copy);
    setBusy(false);
    return value;
  }

  async function sendCodeTo(address: EmailAddressResource) {
    await address.prepareVerification({ strategy: "email_code" });
    setPendingId(address.id);
    setCode("");
    return address;
  }

  function startVerifying(address: EmailAddressResource) {
    return run(() => sendCodeTo(address), {
      loading: "Sending a code…",
      success: `Code sent to ${address.emailAddress}`,
      error: "Couldn't send the code. Try again.",
    });
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!checkFilled({ "an email address": newEmail })) return;
    const sent = await run(async () => sendCodeTo(await addEmail(newEmail.trim())), {
      loading: "Adding your email…",
      success: (address) => `Code sent to ${address.emailAddress}`,
      error: "Couldn't add that email. Try again.",
    });
    if (sent) setNewEmail("");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!pending || !checkFilled({ "the code from your email": code })) return;
    const verified = await run(
      async () => {
        const address = await pending.attemptVerification({ code: code.trim() });
        if (makePrimary) await setPrimary(address.id);
        return address;
      },
      {
        loading: "Checking the code…",
        success: (address) => (makePrimary ? `${address.emailAddress} is now your main email` : `${address.emailAddress} is confirmed`),
        error: "That code didn't work.",
      },
    );
    if (verified) setPendingId(null);
  }

  function makeMain(address: EmailAddressResource) {
    return run(() => setPrimary(address.id), {
      loading: "Changing your main email…",
      success: `${address.emailAddress} is now your main email`,
      error: "Couldn't change your main email. Try again.",
    });
  }

  async function remove(address: EmailAddressResource) {
    const ok = await confirm({ title: `Remove ${address.emailAddress}?`, body: "You won't be able to sign in with it.", confirmLabel: "Remove" });
    if (!ok) return;
    await run(() => removeEmail(address), {
      loading: `Removing ${address.emailAddress}…`,
      success: `${address.emailAddress} removed`,
      error: "Couldn't remove that email. Try again.",
    });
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
                {primary && <span className="badge-accent">Main</span>}
                {!verified && <span className="text-sm text-strike">Not confirmed</span>}
              </span>
              {!primary && (
                <span className="flex gap-2">
                  {verified ? (
                    <button type="button" className="pill" disabled={busy} onClick={() => makeMain(address)}>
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
        <form onSubmit={verify} className="flex flex-col gap-3" noValidate>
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
        <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row sm:items-end" noValidate>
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
      {confirmDialog}
    </section>
  );
}
