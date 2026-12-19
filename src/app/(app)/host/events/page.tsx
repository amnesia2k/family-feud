import type { Metadata } from "next";
import { MyEvents } from "@/features/events/my-events.tsx";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({ title: "Events", description: "Run a whole night of games with one join code and one leaderboard.", index: false });

// Private page behind the host sign-in gate (see host/layout.tsx). Each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function EventsPage() {
  return <MyEvents />;
}
