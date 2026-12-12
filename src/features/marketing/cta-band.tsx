import Link from "next/link";
import { buttonClass } from "@/components/ui/button.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";

/** The closing push: one big button on the brand colour, with counters scattered around it. */
export function CtaBand() {
  return (
    <section className="px-5 py-20 sm:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-brand px-6 py-16 text-center text-on-brand sm:px-12" style={{ boxShadow: "0 8px 0 var(--color-brand-edge)" }}>
        <TeamShape shape="star" className="hero-float absolute top-8 left-[8%] h-12 w-12 text-accent" />
        <TeamShape shape="heart" className="hero-float absolute right-[10%] bottom-10 h-10 w-10 text-on-brand/40 [animation-delay:-1.5s]" />
        <TeamShape shape="diamond" className="hero-float absolute top-12 right-[22%] h-7 w-7 text-on-brand/30 [animation-delay:-2.4s]" />
        <h2 className="relative font-display text-4xl font-bold text-balance sm:text-6xl">Deal the first game tonight.</h2>
        <p className="relative mx-auto mt-4 max-w-xl text-lg text-pretty opacity-90">Open a room, put the board on the TV and let the room do the rest.</p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/host" className={buttonClass("accent", "lg")}>
            Host a game
          </Link>
          <Link href="/how-to-play" className={buttonClass("secondary", "lg")}>
            Read the rules
          </Link>
        </div>
      </div>
    </section>
  );
}
