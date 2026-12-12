import type { Metadata } from "next";
import Link from "next/link";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { RulesGlance } from "@/features/how-to-play/rules-glance.tsx";
import { RulesGuide } from "@/features/how-to-play/rules-guide.tsx";
import { RulesHero } from "@/features/how-to-play/rules-hero.tsx";
import { RulesToc } from "@/features/how-to-play/rules-toc.tsx";
import { SiteFooter } from "@/features/marketing/site-footer.tsx";
import { SiteNav } from "@/features/marketing/site-nav.tsx";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "How to Play Survey Says: Rules & Fast Money",
  description:
    "Learn how to play Survey Says: the face-off, playing or passing the board, strikes and steals, round multipliers, Sudden Death, and the Fast Money bonus round.",
  path: "/how-to-play",
});

export default function HowToPlay() {
  return (
    <main className="felt-table min-h-dvh">
      <SiteNav />
      <RulesHero />
      <div className="mx-auto flex max-w-7xl flex-col gap-16 px-5 pb-20 sm:px-8">
        <RulesGlance />
        <div className="grid items-start gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <RulesToc />
          <RulesGuide />
        </div>
        <section className="flex flex-col items-center gap-5 rounded-[2rem] bg-brand px-6 py-14 text-center text-on-brand" style={{ boxShadow: "0 8px 0 var(--color-brand-edge)" }} aria-labelledby="rules-cta">
          <h2 id="rules-cta" className="font-display text-4xl font-bold text-balance sm:text-5xl">
            Ready for the first buzz?
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/host" className={buttonClass("accent", "lg")}>
              <SiteIcon name="play" className="h-5 w-5" /> Host a game
            </Link>
            <Link href="/join" className={buttonClass("secondary", "lg")}>
              Join with code
            </Link>
          </div>
        </section>
      </div>
      <SiteFooter />
    </main>
  );
}
