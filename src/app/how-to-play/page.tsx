import type { Metadata } from "next";
import { GamesRules } from "@/features/how-to-play/games-rules.tsx";
import { NeedsAndTips, NightSteps, OverviewCta, OverviewHero, ThreeScreens } from "@/features/how-to-play/platform-overview.tsx";
import { EventModeGuide } from "@/features/marketing/event-mode.tsx";
import { SiteFooter } from "@/features/marketing/site-footer.tsx";
import { SiteNav } from "@/features/marketing/site-nav.tsx";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "How PartyDeck Works: Host Party Games on Your TV",
  description:
    "How a PartyDeck game night works: the big screen, the host's console and guests' phones, step by step, plus the full rules for Survey Says, Quiz Race and Guess the Word.",
  path: "/how-to-play",
});

/** The platform overview. Each game's own rules open from its card. */
export default function HowToPlay() {
  return (
    <main className="felt-table min-h-dvh">
      <SiteNav />
      <OverviewHero />
      <div className="mx-auto flex max-w-7xl flex-col gap-20 px-5 pb-20 sm:px-8">
        <ThreeScreens />
        <NightSteps />
        <GamesRules />
        <EventModeGuide />
        <NeedsAndTips />
        <OverviewCta />
      </div>
      <SiteFooter />
    </main>
  );
}
