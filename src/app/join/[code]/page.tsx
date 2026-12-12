import type { Metadata } from "next";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { pageMeta } from "@/lib/site";
import { Suspense } from "react";
import TeamPhone from "./team-phone.tsx";

export const metadata: Metadata = pageMeta({ title: "Team buzzer", description: "Your team's buzzer for this game.", index: false });

export default function Page({ params }: PageProps<"/join/[code]">) {
  return (
    <Suspense fallback={<LoadingScreen label="Finding the game" />}>
      <TeamPhone params={params} />
    </Suspense>
  );
}
