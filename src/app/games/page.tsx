import type { Metadata } from "next";
import { GameCatalogue } from "@/features/games/game-catalogue.tsx";
import { OverviewCta } from "@/features/how-to-play/platform-overview.tsx";
import { SiteFooter } from "@/features/marketing/site-footer.tsx";
import { SiteNav } from "@/features/marketing/site-nav.tsx";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Party Games for Your TV: Survey Says, Quiz Race, Guess the Word",
  description:
    "Every PartyDeck game in one place: who plays, how long a game runs, what guests do on their phones and what the host needs. Survey Says, Quiz Race and Guess the Word are live, with more on the way.",
  path: "/games",
});

/** The public game catalogue. */
export default function GamesPage() {
  return (
    <main className="felt-table min-h-dvh">
      <SiteNav />
      <div className="mx-auto flex max-w-7xl flex-col gap-16 pb-20">
        <GameCatalogue />
        <div className="px-5 sm:px-8">
          <OverviewCta />
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
