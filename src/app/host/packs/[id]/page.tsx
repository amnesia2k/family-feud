import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { Suspense } from "react";
import PackEditor from "./pack-editor.tsx";

export const metadata: Metadata = pageMeta({ title: "Edit pack", description: "Edit a question pack.", index: false });

export default function Page({ params }: PageProps<"/host/packs/[id]">) {
  return (
    <Suspense fallback={<main className="flex min-h-dvh items-center justify-center text-muted">Loading…</main>}>
      <PackEditor params={params} />
    </Suspense>
  );
}
