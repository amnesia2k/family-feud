import type { Metadata } from "next";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { pageMeta } from "@/lib/site";
import { Suspense } from "react";
import { PackEditorRoute } from "@/features/packs/pack-editor-route.tsx";

export const metadata: Metadata = pageMeta({ title: "Edit pack", description: "Edit a question pack.", index: false });

// Private page that renders behind the host sign-in gate (see host/layout.tsx).
// instant = false on a layout only covers its own segment, so each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function Page({ params, searchParams }: PageProps<"/host/packs/[id]">) {
  return (
    <Suspense fallback={<LoadingScreen label="Opening the pack" />}>
      <PackEditorRoute params={params} searchParams={searchParams} />
    </Suspense>
  );
}
