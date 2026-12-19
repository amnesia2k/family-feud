import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { GuessTheWordSetup } from "@/features/games/guess-the-word-setup.tsx";

export const metadata: Metadata = pageMeta({ title: "Set up Guess the Word", description: "The word is on one phone. Describe it or act it out; the team shouts before the clock runs out.", index: false });

// Private page behind the host sign-in gate (see host/layout.tsx). Each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function GuessTheWordSetupPage() {
  return <GuessTheWordSetup />;
}
