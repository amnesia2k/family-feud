import type { Metadata } from "next";
import { Suspense } from "react";
import TeamPhone from "./team-phone.tsx";

export const metadata: Metadata = { title: "Buzzer · Family Feud" };

export default function Page({ params }: PageProps<"/join/[code]">) {
  return (
    <Suspense fallback={<main className="flex min-h-dvh items-center justify-center text-muted">Loading…</main>}>
      <TeamPhone params={params} />
    </Suspense>
  );
}
