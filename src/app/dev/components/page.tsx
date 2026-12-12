import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { ComponentsGallery } from "@/features/design-system/components-gallery.tsx";
import { showDevRoutes } from "@/lib/site";

export const metadata: Metadata = { title: "Components", robots: { index: false, follow: false } };

/** Dev-only gallery of the design system (stacks/personalization.md §9). */
export default function DevComponentsPage() {
  if (!showDevRoutes) notFound();
  return (
    // The gallery reads ?palette=&heading=&text= to preview a look.
    <Suspense fallback={<LoadingScreen label="Laying out the pieces" />}>
      <ComponentsGallery />
    </Suspense>
  );
}
