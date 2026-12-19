import type { Metadata } from "next";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { pageMeta } from "@/lib/site";
import { Suspense } from "react";
import { PlayerShell } from "@/platform/shells/player-shell.tsx";

export const metadata: Metadata = pageMeta({ title: "Join the game", description: "Play along from your phone.", index: false });

export default function Page({ params }: PageProps<"/join/[code]">) {
  return (
    <Suspense fallback={<LoadingScreen label="Finding the game" />}>
      <PlayerShell params={params} />
    </Suspense>
  );
}
