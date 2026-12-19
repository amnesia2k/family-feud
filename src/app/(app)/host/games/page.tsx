import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { AllGames } from "@/features/games/all-games.tsx";

export const metadata: Metadata = pageMeta({ title: "Games", description: "Every PartyDeck game: the ones you can host tonight, and what's coming next.", index: false });

// Private page behind the host sign-in gate (see host/layout.tsx). Each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function GamesPage() {
  return <AllGames />;
}
