import { buttonClass } from "@/components/ui/button.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { RULES } from "@/shared/rules.ts";

/** The top of the rules page: what it covers and a way straight in. */
export function RulesHero() {
  return (
    <section className="relative overflow-hidden px-5 pt-6 pb-14 sm:px-8 lg:pt-12" aria-labelledby="rules-title">
      <TeamShape shape="star" className="hero-float absolute top-10 right-[8%] hidden h-14 w-14 text-accent sm:block" />
      <TeamShape shape="triangle" className="hero-float absolute right-[22%] bottom-8 hidden h-9 w-9 text-team-2 [animation-delay:-2s] sm:block" />
      <TeamShape shape="circle" className="hero-float absolute top-24 right-[30%] hidden h-6 w-6 text-brand [animation-delay:-3.5s] lg:block" />
      <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-paper px-4 py-1.5 font-display text-sm font-bold" style={{ boxShadow: "0 3px 0 var(--color-line)" }}>
          <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
          Survey Says · the guide to game night
        </span>
        <h1 id="rules-title" className="max-w-4xl font-display text-[clamp(2.75rem,6.5vw,5rem)] leading-[0.95] font-bold tracking-tight text-balance">
          Learn the rules. Own the <span className="hero-highlight">board.</span>
        </h1>
        <p className="max-w-2xl text-xl text-pretty text-muted">
          Two teams. {RULES.surveySize} survey answers. A room full of big guesses. Here is how to take your team from the first buzzer to Fast Money.
        </p>
        <div className="flex flex-wrap gap-3">
          <a href="#glance" className={buttonClass("primary", "lg")}>
            Let&apos;s play
          </a>
          <a href="#checklist" className={buttonClass("secondary", "lg")}>
            Moderator checklist
          </a>
        </div>
      </div>
    </section>
  );
}
