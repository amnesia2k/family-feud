"use client";

// First, so it runs before any component (presence needs it on Wi-Fi test pages).
import "@/lib/random-uuid-polyfill.ts";
import { useAuth } from "@clerk/nextjs";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import type { ReactNode } from "react";
import { publicEnv } from "@/config/public-env.ts";

// One client for the whole tab, so subscriptions survive page navigation.
// publicEnv throws at load if the URL is missing: without it every Convex call would hang silently.
const convex = new ConvexReactClient(publicEnv.NEXT_PUBLIC_CONVEX_URL);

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
