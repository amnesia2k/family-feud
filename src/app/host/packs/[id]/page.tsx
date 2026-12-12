import type { Metadata } from "next";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { pageMeta } from "@/lib/site";
import { Suspense } from "react";
import PackEditor from "./pack-editor.tsx";

export const metadata: Metadata = pageMeta({ title: "Edit pack", description: "Edit a question pack.", index: false });

export default function Page({ params }: PageProps<"/host/packs/[id]">) {
  return (
    <Suspense fallback={<LoadingScreen label="Opening the pack" />}>
      <PackEditor params={params} />
    </Suspense>
  );
}
