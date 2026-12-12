"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import Link from "next/link";

/** Top-bar account control: a sign-in link for guests; for hosts, their name (to the account page) and sign out. */
export function UserMenu() {
  const { isLoaded, user } = useUser();
  const { signOut } = useClerk();
  if (!isLoaded) return null;

  if (!user) {
    return (
      <Link href="/sign-in" className="pill ml-auto">
        Sign in
      </Link>
    );
  }

  const label = user.fullName || user.primaryEmailAddress?.emailAddress || "Host";
  return (
    <div className="ml-auto flex items-center gap-3">
      <Link href="/host/account" className="hidden max-w-48 truncate text-sm text-muted underline-offset-2 hover:underline sm:inline">
        {label}
      </Link>
      <button type="button" className="pill" onClick={() => signOut({ redirectUrl: "/" })}>
        Sign out
      </button>
    </div>
  );
}
