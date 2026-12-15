import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { QuizRaceSetup } from "@/features/games/quiz-race-setup.tsx";

export const metadata: Metadata = pageMeta({ title: "Set up Quiz Race", description: "Questions on the TV, answers on every phone. Faster right answers climb the board.", index: false });

// Private page behind the host sign-in gate (see host/layout.tsx). Each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function QuizRaceSetupPage() {
  return <QuizRaceSetup />;
}
