import type { Metadata } from "next";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { pageMeta } from "@/lib/site";
import { Suspense } from "react";
import HostConsole from "./host-console.tsx";

export const metadata: Metadata = pageMeta({ title: "Host console", description: "Run your Survey Says game: reveal answers, mark strikes and move the show on.", index: false });

// Private page that renders behind the host sign-in gate (see host/layout.tsx).
// instant = false on a layout only covers its own segment, so each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function Page({ params }: PageProps<"/host/[room]">) {
  return (
    <Suspense fallback={<LoadingScreen label="Opening your room" />}>
      <HostConsole params={params} />
    </Suspense>
  );
}
