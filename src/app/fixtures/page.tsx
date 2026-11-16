import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import FixturesClient from "./fixtures-client.tsx";

export const metadata: Metadata = pageMeta({ title: "Fixtures", description: "Design fixtures.", index: false });

/** Development-only gallery of every board and buzzer state. */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense fallback={<main className="p-6 text-muted">Loading fixtures…</main>}>
      <FixturesClient />
    </Suspense>
  );
}
