import type { Metadata } from "next";
import { Suspense } from "react";
import HostConsole from "./host-console.tsx";

export const metadata: Metadata = { title: "Moderator · Family Feud" };

export default function Page({ params }: PageProps<"/host/[room]">) {
  return (
    <Suspense fallback={<main className="flex min-h-dvh items-center justify-center text-muted">Loading…</main>}>
      <HostConsole params={params} />
    </Suspense>
  );
}
