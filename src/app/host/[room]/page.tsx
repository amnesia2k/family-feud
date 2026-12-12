import type { Metadata } from "next";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { pageMeta } from "@/lib/site";
import { Suspense } from "react";
import HostConsole from "./host-console.tsx";

export const metadata: Metadata = pageMeta({ title: "Moderator", description: "Moderator controls for this room.", index: false });

export default function Page({ params }: PageProps<"/host/[room]">) {
  return (
    <Suspense fallback={<LoadingScreen label="Opening your room" />}>
      <HostConsole params={params} />
    </Suspense>
  );
}
