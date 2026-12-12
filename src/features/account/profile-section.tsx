"use client";

import { useReverification } from "@clerk/nextjs";
import type { UserResource } from "@clerk/nextjs/types";
import { useState } from "react";
import { clerkMessage, wasCancelled } from "./clerk-error.ts";
import { SectionStatus, type Status } from "./section-status.tsx";
import type { OnNeedsReverification } from "./use-reverify.tsx";

/** First name, last name and username. Convex picks the change up from Clerk's webhook. */
export function ProfileSection({ user, onNeedsReverification }: { user: UserResource; onNeedsReverification: OnNeedsReverification }) {
  const [firstName, setFirstName] = useState(user.firstName ?? "");
  const [lastName, setLastName] = useState(user.lastName ?? "");
  const [username, setUsername] = useState(user.username ?? "");
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const update = useReverification((params: Parameters<UserResource["update"]>[0]) => user.update(params), { onNeedsReverification });

  const changed = firstName.trim() !== (user.firstName ?? "") || lastName.trim() !== (user.lastName ?? "") || username.trim() !== (user.username ?? "");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      await update({ firstName: firstName.trim(), lastName: lastName.trim(), username: username.trim() });
      setStatus({ ok: true, message: "Saved." });
    } catch (err) {
      if (!wasCancelled(err)) setStatus({ ok: false, message: clerkMessage(err, "Couldn't save your profile. Try again.") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="panel flex flex-col gap-4">
      <h2 className="panel-heading-sm">Profile</h2>
      <div className="auth-field-row">
        <div>
          <label className="label" htmlFor="first-name">
            First name
          </label>
          <input id="first-name" className="input" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" required />
        </div>
        <div>
          <label className="label" htmlFor="last-name">
            Last name
          </label>
          <input id="last-name" className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="username">
          Username
        </label>
        <input
          id="username"
          className="input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          minLength={4}
          required
        />
        <p className="mt-1 text-sm text-muted">You can sign in with it instead of your email.</p>
      </div>
      <SectionStatus status={status} />
      <button className="btn-primary self-start" disabled={busy || !changed}>
        {busy ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
