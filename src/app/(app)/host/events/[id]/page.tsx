import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { EventConsole } from "@/features/events/event-console.tsx";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({ title: "Event", description: "Run your event: the TV, the games and the leaderboard.", index: false });

// Private page behind the host sign-in gate (see host/layout.tsx).
export const instant = false;

export default function EventPage({ params }: PageProps<"/host/events/[id]">) {
  return (
    <Suspense fallback={<LoadingScreen label="Loading the event" />}>
      <EventConsole params={params} />
    </Suspense>
  );
}
