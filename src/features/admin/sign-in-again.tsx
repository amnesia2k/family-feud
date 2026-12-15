"use client";

import { useClerk } from "@clerk/nextjs";
import { useState } from "react";
import { Button } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";

/**
 * The admin page asks for a fresh sign-in when the last one is old (Clerk's
 * free plan has no second factor to ask for instead). Signing out and back
 * in returns to this same secret address, which the browser still shows.
 * PhoneShell carries the light/dark toggle.
 */
export function SignInAgain() {
  const { signOut } = useClerk();
  const [busy, setBusy] = useState(false);

  async function restart() {
    setBusy(true);
    const back = window.location.pathname + window.location.search;
    await signOut({ redirectUrl: `/sign-in?redirect_url=${encodeURIComponent(back)}` });
  }

  return (
    <PhoneShell>
      <div className="flex flex-col items-center gap-4 text-center">
        <h1 className="font-display text-3xl leading-tight font-bold">Sign in again</h1>
        <p className="text-muted">It&apos;s been a while since you signed in. Sign in again to open this page.</p>
        <Button size="lg" className="w-full" onClick={restart} loading={busy} loadingLabel="Signing you out…">
          Sign in again
        </Button>
      </div>
    </PhoneShell>
  );
}
