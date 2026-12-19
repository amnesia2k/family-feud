import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMeta } from "@/lib/site";

// /join is a client page, so its metadata lives here. Room pages under it
// (/join/[code]) override this with noindex.
export const metadata: Metadata = pageMeta({
  title: "Join a Game",
  description: "Joining a party game? Enter the room code from the big screen and your phone becomes your buzzer, answer pad or clue card. No app or account needed.",
  path: "/join",
});

export default function JoinLayout({ children }: { children: ReactNode }) {
  return children;
}
