import type { Metadata } from "next";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { pageMeta } from "@/lib/site";
import { Suspense } from "react";
import { DisplayShell } from "@/platform/shells/display-shell.tsx";

export const metadata: Metadata = pageMeta({ title: "Game board", description: "The shared game board for this room.", index: false });

export default function Page({ params }: PageProps<"/display/[room]">) {
  return (
    <Suspense fallback={<LoadingScreen label="Setting up the board" tone="dark" />}>
      <DisplayShell params={params} />
    </Suspense>
  );
}
