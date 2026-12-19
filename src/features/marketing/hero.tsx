import Link from "next/link";
import { buttonClass } from "@/components/ui/button.tsx";
import { SiteIcon } from "@/components/site-icon";
import { LIVE_GAMES, nameList } from "@/features/games/catalog.ts";
import { HeroScene } from "./hero-scene.tsx";
import { JoinCodeBox } from "./join-code-box.tsx";

/** First screen: what it is, the two ways in (host or join), and the scene that shows it. */
export function Hero() {
  return (
    <section className="relative px-5 pt-6 pb-20 sm:px-8 lg:pt-12" aria-labelledby="hero-title">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="flex flex-col items-start gap-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-paper px-4 py-1.5 font-display text-sm font-bold" style={{ boxShadow: "0 3px 0 var(--color-line)" }}>
            <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
            {nameList(LIVE_GAMES)} are live · more games on the way
          </span>
          <h1 id="hero-title" className="font-display text-[clamp(3rem,7vw,5.6rem)] leading-[0.95] font-bold tracking-tight text-balance">
            Game night, <span className="hero-highlight">dealt</span> to every phone.
          </h1>
          <p className="max-w-xl text-xl text-pretty text-muted">
            Party games for weddings, birthdays and office parties. The game goes on the TV, every guest plays from their phone, and you run the show.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/host" className={buttonClass("primary", "lg")}>
              <SiteIcon name="play" className="h-5 w-5" /> Host a game
            </Link>
            <Link href="#how-it-works" className={buttonClass("secondary", "lg")}>
              See how it works
            </Link>
          </div>
          <div className="flex w-full flex-col gap-2 pt-2">
            <p className="font-display text-sm font-bold text-muted">At a party already? Type the code on the TV.</p>
            <JoinCodeBox />
          </div>
        </div>
        <HeroScene />
      </div>
    </section>
  );
}
