import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMeta } from "@/lib/site";

// /join is a client page, so its metadata lives here. Room pages under it
// (/join/[code]) override this with noindex.
export const metadata: Metadata = pageMeta({
  title: "Join a Game",
  description: "Joining a Family Feud game? Enter the room code from the big screen and your phone becomes your team's buzzer. No app or account needed.",
  path: "/join",
});

export default function JoinLayout({ children }: { children: ReactNode }) {
  return children;
}
