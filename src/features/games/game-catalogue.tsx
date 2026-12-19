import Link from "next/link";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { CatalogueCard } from "./catalogue-card.tsx";
import { COMING_GAMES, LIVE_GAMES, nameList } from "./catalog.ts";

// The public /games page. No Clerk or Convex: it is prerendered and should
// stay as light as the home page.

/** Every game in the deck, live ones first, with the facts a host plans a night around. */
export function GameCatalogue() {
  return (
    <>
      <section className="relative overflow-hidden px-5 pt-6 pb-12 sm:px-8 lg:pt-12" aria-labelledby="catalogue-title">
        <TeamShape shape="diamond" className="hero-float absolute top-10 right-[10%] hidden h-12 w-12 text-accent sm:block" />
        <TeamShape shape="circle" className="hero-float absolute right-[26%] bottom-6 hidden h-7 w-7 text-brand [animation-delay:-2.5s] sm:block" />
        <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-5">
          <p className="font-display font-bold text-brand">The games</p>
          <h1 id="catalogue-title" className="max-w-4xl font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] font-bold tracking-tight text-balance">
            Pick tonight&apos;s game.
          </h1>
          <p className="max-w-2xl text-xl text-pretty text-muted">
            {nameList(LIVE_GAMES)} are ready to play. Each card says who plays, about how long it runs, and what guests do on their phones. Every game joins the same way: scan
            the QR on the TV.{" "}
            <Link href="/how-to-play" className="font-semibold text-brand underline-offset-4 hover:underline">
              How a game night works
            </Link>
            .
          </p>
        </div>
      </section>

      <section aria-labelledby="live-title" className="flex flex-col gap-5 px-5 sm:px-8">
        <h2 id="live-title" className="font-display text-3xl font-bold">
          Play tonight
        </h2>
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {LIVE_GAMES.map((game) => (
            <li key={game.id}>
              <CatalogueCard game={game} />
            </li>
          ))}
        </ul>
      </section>

      {COMING_GAMES.length > 0 && (
        <section aria-labelledby="coming-title" className="flex flex-col gap-5 px-5 sm:px-8">
          <div>
            <h2 id="coming-title" className="font-display text-3xl font-bold">
              Coming to the deck
            </h2>
            <p className="text-muted">Being built now. Here&apos;s how they&apos;ll play.</p>
          </div>
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {COMING_GAMES.map((game) => (
              <li key={game.id}>
                <CatalogueCard game={game} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
