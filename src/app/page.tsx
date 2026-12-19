import type { Metadata } from "next";
import { CtaBand } from "@/features/marketing/cta-band.tsx";
import { Faq, FAQS } from "@/features/marketing/faq.tsx";
import { EventModeSection } from "@/features/marketing/event-mode.tsx";
import { FeatureGrid } from "@/features/marketing/feature-grid.tsx";
import { GameDeck } from "@/features/marketing/game-deck.tsx";
import { Hero } from "@/features/marketing/hero.tsx";
import { HowItWorks } from "@/features/marketing/how-it-works.tsx";
import { OccasionMarquee } from "@/features/marketing/occasion-marquee.tsx";
import { SiteFooter } from "@/features/marketing/site-footer.tsx";
import { SiteNav } from "@/features/marketing/site-nav.tsx";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, shareTags } from "@/lib/site";

const TITLE = `${SITE_NAME}: Host Party Games on the TV, Played from Phones`;

export const metadata: Metadata = shareTags("/", TITLE, SITE_DESCRIPTION);

// Structured data so search engines understand the app and can show the FAQ.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL.href,
      description: SITE_DESCRIPTION,
      applicationCategory: "GameApplication",
      operatingSystem: "Any (runs in the browser)",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ],
};

export default function Home() {
  return (
    <main className="felt-table min-h-dvh">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteNav />
      <Hero />
      <OccasionMarquee />
      <GameDeck />
      <HowItWorks />
      <EventModeSection />
      <FeatureGrid />
      <Faq />
      <CtaBand />
      <SiteFooter />
    </main>
  );
}
