import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { Suspense } from "react";
import TeamPhone from "./team-phone.tsx";

export const metadata: Metadata = pageMeta({ title: "Team buzzer", description: "Your team's buzzer for this game.", index: false });

export default function Page({ params }: PageProps<"/join/[code]">) {
  return (
    <Suspense fallback={<main className="flex min-h-dvh items-center justify-center text-muted">Loading…</main>}>
      <TeamPhone params={params} />
    </Suspense>
  );
}
