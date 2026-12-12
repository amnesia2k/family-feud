"use client";

// First, so it runs before any component (presence needs it on Wi-Fi test pages).
import "@/lib/random-uuid-polyfill.ts";
import { useAuth } from "@clerk/nextjs";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import type { ReactNode } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
if (!convexUrl) {
  // Fail loudly at startup: without it every Convex call would hang silently.
  throw new Error("NEXT_PUBLIC_CONVEX_URL is not set. Run `bunx convex dev` to create .env.local.");
}

// One client for the whole tab, so subscriptions survive page navigation.
const convex = new ConvexReactClient(convexUrl);

/**
 * Gives every page a Convex client that sends the Clerk session token, so
 * Convex functions can read the signed-in host. Must sit inside ClerkProvider.
 */
export function ConvexClientProvider({ children }: { children: ReactNode }) {
  return (
    <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}
