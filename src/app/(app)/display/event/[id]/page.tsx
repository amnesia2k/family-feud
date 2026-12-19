import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { EventDisplay } from "@/features/events/event-display.tsx";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({ title: "Event TV", description: "The shared screen for this event.", index: false });

export default function Page({ params }: PageProps<"/display/event/[id]">) {
  return (
    <Suspense fallback={<LoadingScreen label="Setting up the TV" tone="dark" />}>
      <EventDisplay params={params} />
    </Suspense>
  );
}
