import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RequireHost } from "@/features/auth/require-host.tsx";
import { pageMeta } from "@/lib/site";

// /host is a client page, so its metadata lives here. Rooms and pack screens
// under it override this with noindex.
export const metadata: Metadata = pageMeta({
  title: "Your games",
  description: "Host free party games: Survey Says, Quiz Race or Guess the Word. Pick a pack or write your own, and put the board on your TV while guests play from their phones.",
  path: "/host",
});

// Host pages render only after Convex confirms the signed-in host (RequireHost),
// so the prerendered shell is the loading gate and the page itself is
// dropped from it. That is the intent: these pages are private and load live
// data in the browser. This opts /host out of instant-navigation validation;
// it covers only this segment, so each nested host route repeats it.
export const instant = false;

export default function HostLayout({ children }: { children: ReactNode }) {
  return <RequireHost>{children}</RequireHost>;
}
