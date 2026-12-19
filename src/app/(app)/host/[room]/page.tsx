import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { pageMeta } from "@/lib/site";
import { HostShell } from "@/platform/shells/host-shell.tsx";

export const metadata: Metadata = pageMeta({ title: "Host console", description: "Run your game from your phone: move the show on and keep score.", index: false });

// Private page that renders behind the host sign-in gate (see host/layout.tsx).
// instant = false on a layout only covers its own segment, so each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function Page({ params }: PageProps<"/host/[room]">) {
  return (
    <Suspense fallback={<LoadingScreen label="Opening your room" />}>
      <HostShell params={params} />
    </Suspense>
  );
}
