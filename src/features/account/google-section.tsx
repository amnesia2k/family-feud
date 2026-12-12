"use client";

import { useReverification } from "@clerk/nextjs";
import type { ExternalAccountResource, UserResource } from "@clerk/nextjs/types";
import { useState } from "react";
import { useConfirm } from "@/components/confirm-dialog.tsx";
import { clerkMessage, wasCancelled } from "./clerk-error.ts";
import { SectionStatus, type Status } from "./section-status.tsx";
import type { OnNeedsReverification } from "./use-reverify.tsx";

/** Link or unlink the host's Google account, for "Continue with Google". */
export function GoogleSection({ user, onNeedsReverification }: { user: UserResource; onNeedsReverification: OnNeedsReverification }) {
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  const google = user.externalAccounts.find((a) => a.provider === "google") ?? null;
  const linked = google?.verification?.status === "verified";

  const connect = useReverification(
    // Google sends the host back to this page once they approve.
    () => user.createExternalAccount({ strategy: "oauth_google", redirectUrl: window.location.href }),
    { onNeedsReverification },
  );
  const disconnect = useReverification((account: ExternalAccountResource) => account.destroy(), { onNeedsReverification });

  async function link() {
    setBusy(true);
    setStatus(null);
    try {
      // A half-finished earlier attempt blocks a new one.
      if (google && !linked) await disconnect(google);
      const account = await connect();
      const next = account.verification?.externalVerificationRedirectURL;
      if (next) window.location.href = next.href;
      else setStatus({ ok: false, message: "Google didn't return a sign-in page. Try again." });
    } catch (err) {
      if (!wasCancelled(err)) setStatus({ ok: false, message: clerkMessage(err, "Couldn't connect Google. Try again.") });
      setBusy(false);
    }
  }

  async function unlink(account: ExternalAccountResource) {
    const ok = await confirm({ title: "Disconnect Google?", body: "You'll sign in with your email or username and password instead.", confirmLabel: "Disconnect" });
    if (!ok) return;
    setBusy(true);
    setStatus(null);
    try {
      await disconnect(account);
      setStatus({ ok: true, message: "Google disconnected." });
    } catch (err) {
      if (!wasCancelled(err)) setStatus({ ok: false, message: clerkMessage(err, "Couldn't disconnect Google. Try again.") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel flex flex-col gap-4">
      <h2 className="panel-heading-sm">Google</h2>
      {linked && google ? (
        <>
          <p>
            Connected as <strong>{google.emailAddress}</strong>.
          </p>
          {/* Without a password, Google is this host's only way back in. */}
          {!user.passwordEnabled && <p className="text-sm text-muted">Set a password above before disconnecting, so you can still sign in.</p>}
          <button type="button" className="btn-secondary self-start" disabled={busy || !user.passwordEnabled} onClick={() => unlink(google)}>
            Disconnect Google
          </button>
        </>
      ) : (
        <>
          <p className="text-muted">Connect Google to sign in with one tap.</p>
          <button type="button" className="btn-secondary self-start" disabled={busy} onClick={link}>
            {busy ? "Opening Google…" : "Connect Google"}
          </button>
        </>
      )}
      <SectionStatus status={status} />
      {confirmDialog}
    </section>
  );
}
