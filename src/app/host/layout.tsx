import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RequireHost } from "@/features/auth/require-host.tsx";
import { pageMeta } from "@/lib/site";

// /host is a client page, so its metadata lives here. Rooms and pack screens
// under it override this with noindex.
export const metadata: Metadata = pageMeta({
  title: "Host a Game",
  description: "Start a free Family Feud game: pick a question pack or write your own, open a room, and put the board on your TV while teams buzz in from their phones.",
  path: "/host",
});

export default function HostLayout({ children }: { children: ReactNode }) {
  return <RequireHost>{children}</RequireHost>;
}
