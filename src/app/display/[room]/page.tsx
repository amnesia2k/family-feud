import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { Suspense } from "react";
import Display from "./display.tsx";

export const metadata: Metadata = pageMeta({ title: "Game board", description: "The shared game board for this room.", index: false });

export default function Page({ params }: PageProps<"/display/[room]">) {
  return (
    <Suspense fallback={<main className="surface-dark flex h-dvh items-center justify-center bg-stage text-white">Loading board…</main>}>
      <Display params={params} />
    </Suspense>
  );
}
