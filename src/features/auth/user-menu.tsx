"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import Link from "next/link";

/** Top-bar account control: a sign-in link for guests, name + sign out for hosts. */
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
      <span className="hidden max-w-48 truncate text-sm text-muted sm:inline">{label}</span>
      <button type="button" className="pill" onClick={() => signOut({ redirectUrl: "/" })}>
        Sign out
      </button>
    </div>
  );
}
