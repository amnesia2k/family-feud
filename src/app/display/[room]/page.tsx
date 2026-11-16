import type { Metadata } from "next";
import { Suspense } from "react";
import Display from "./display.tsx";

export const metadata: Metadata = { title: "Board · Family Feud" };

export default function Page({ params }: PageProps<"/display/[room]">) {
  return (
    <Suspense fallback={<main className="surface-dark flex h-dvh items-center justify-center bg-stage text-white">Loading board…</main>}>
      <Display params={params} />
    </Suspense>
  );
}
