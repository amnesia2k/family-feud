import Link from "next/link";
import type { ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";

// The parts of /how-to-play that hold for every game on PartyDeck. Each
// game's own rules open from its card in GamesRules, as a modal.

/** The top of the page: what PartyDeck is, in one breath. */
export function OverviewHero() {
  return (
    <section className="relative overflow-hidden px-5 pt-6 pb-14 sm:px-8 lg:pt-12" aria-labelledby="overview-title">
      <TeamShape shape="star" className="hero-float absolute top-10 right-[8%] hidden h-14 w-14 text-accent sm:block" />
      <TeamShape shape="triangle" className="hero-float absolute right-[22%] bottom-8 hidden h-9 w-9 text-team-2 [animation-delay:-2s] sm:block" />
      <TeamShape shape="circle" className="hero-float absolute top-24 right-[30%] hidden h-6 w-6 text-brand [animation-delay:-3.5s] lg:block" />
      <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-paper px-4 py-1.5 font-display text-sm font-bold" style={{ boxShadow: "0 3px 0 var(--color-line)" }}>
          <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
          How PartyDeck works
        </span>
        <h1 id="overview-title" className="max-w-4xl font-display text-[clamp(2.75rem,6.5vw,5rem)] leading-[0.95] font-bold tracking-tight text-balance">
          One big screen. Everyone&apos;s <span className="hero-highlight">phones.</span> You run the show.
        </h1>
        <p className="max-w-2xl text-xl text-pretty text-muted">
          Every game on PartyDeck plays the same way, so once you&apos;ve hosted one you can host them all. Here&apos;s how a game night comes together, and the rules for each game.
        </p>
        <div className="flex flex-wrap gap-3">
          <a href="#night" className={buttonClass("primary", "lg")}>
            Walk me through it
          </a>
          <a href="#games" className={buttonClass("secondary", "lg")}>
            Rules for each game
          </a>
        </div>
      </div>
    </section>
  );
}

const SCREENS: { icon: string; title: string; who: string; body: string }[] = [
  {
    icon: "tv",
    title: "The big screen",
    who: "A TV, projector or laptop everyone can see",
    body: "Shows the room code and QR to join, then the questions, the board, the clock and the scores. It only ever shows what the whole room is allowed to see.",
  },
  {
    icon: "settings",
    title: "Your console",
    who: "The host's phone or laptop",
    body: "Where you run the game: start rounds, reveal answers, judge, and move things along. Only you see the hidden answers.",
  },
  {
    icon: "phone",
    title: "Guests' phones",
    who: "Any phone with a browser",
    body: "Guests scan the QR or type the code. The phone becomes their buzzer or answer pad. No app to install, no account to make.",
  },
];

/** The three screens every game uses, and who holds each one. */
export function ThreeScreens() {
  return (
    <section aria-labelledby="screens-title">
      <p className="font-display font-bold text-brand">The setup</p>
      <h2 id="screens-title" className="font-display text-4xl font-bold text-balance">
        Three screens, one game.
      </h2>
      <ul className="mt-8 grid gap-5 md:grid-cols-3">
        {SCREENS.map((s) => (
          <li key={s.title} className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-6" style={{ boxShadow: "0 6px 0 var(--color-line)" }}>
            <span className="grid h-12 w-12 place-items-center rounded-[var(--radius-control)] bg-brand-tint text-brand" aria-hidden="true">
              <SiteIcon name={s.icon} className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-display text-2xl font-bold">{s.title}</h3>
              <p className="text-sm font-semibold text-muted">{s.who}</p>
            </div>
            <p className="text-pretty">{s.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const STEPS: { title: string; body: ReactNode }[] = [
  { title: "Sign in as the host", body: "Only the host needs an account. It keeps your question packs, your rooms and your look (fonts and colours) in one place." },
  { title: "Pick a game and set it up", body: "Choose the questions, tweak the rules if you like, and add a prize. Every game has its rules a tap away on its setup screen." },
  { title: "Put the board on the big screen", body: "Open the board link on the TV or laptop and go full screen. The board, the console and the phones all wear your look." },
  {
    title: "Guests join",
    body: (
      <>
        They scan the QR on the screen, or go to <strong>/join</strong> and type the room code, then pick a name and an avatar. Depending on the game they claim a team&apos;s buzzer, play solo, or get dealt into even teams.
      </>
    ),
  },
  { title: "Play", body: "You run each round from the console while the big screen plays it out. A phone that drops or reloads picks up where it left off." },
];

/** A game night from sign-in to first buzz. */
export function NightSteps() {
  return (
    <section id="night" className="scroll-mt-6" aria-labelledby="night-title">
      <p className="font-display font-bold text-brand">Game night, step by step</p>
      <h2 id="night-title" className="font-display text-4xl font-bold text-balance">
        From &ldquo;who&apos;s playing?&rdquo; to the first buzz.
      </h2>
      <ol className="mt-8 grid gap-4 lg:grid-cols-5">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-brand font-display text-xl font-bold text-on-brand" style={{ boxShadow: "0 3px 0 var(--color-brand-edge)" }} aria-hidden="true">
              {i + 1}
            </span>
            <h3 className="font-display text-xl leading-tight font-bold">{step.title}</h3>
            <p className="text-pretty text-muted">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const NEEDS = [
  ["A big screen", "A TV, projector, or a laptop the room can see. A laptop plugged into a TV works best."],
  ["The host's device", "Your phone or a second laptop for the console."],
  ["Guests' phones", "One per team, or one each, depending on the game."],
  ["An internet connection", "Wi-Fi or mobile data on every device. Everything runs in the browser."],
] as const;

const TIPS = [
  ["Can guests cheat by looking at their phones?", "No. Hidden answers never leave the server until they're revealed, so neither the big screen nor the phones have them to show. In Guess the Word the word goes to the clue giver's phone and nowhere else, not even your console."],
  ["Someone's phone died. Now what?", "If it comes back, reopening the game link puts it right back in. In Survey Says, if the team needs another phone, open the console's Teams card and release that team's phone; they rejoin from any phone with the same room code."],
  ["Can we play over a video call?", "Yes. Share the board's browser tab on the call, and guests join with the room code on their own phones."],
  ["Can I write my own questions?", "Yes. Under Packs in the host area, write survey questions, quizzes (with pictures) or word lists, import a list you already have, or copy our prompt into any AI chat assistant and paste its reply back. Or start from a built-in pack."],
  ["Can I change how it looks?", "In Settings, pick a palette and fonts. The board and every guest's phone follow your choice; light or dark mode is up to each device."],
] as const;

/** What to bring, and the questions hosts ask before their first game. */
export function NeedsAndTips() {
  return (
    <section className="grid gap-10 lg:grid-cols-[1fr_1.4fr]" aria-labelledby="needs-title">
      <div>
        <p className="font-display font-bold text-brand">What you need</p>
        <h2 id="needs-title" className="font-display text-4xl font-bold text-balance">
          No consoles. No cables to buy.
        </h2>
        <ul className="mt-6 flex flex-col gap-3">
          {NEEDS.map(([title, body]) => (
            <li key={title} className="flex gap-3">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-on-brand" aria-hidden="true">
                <SiteIcon name="check" className="h-4 w-4" />
              </span>
              <span>
                <strong className="font-display text-lg">{title}</strong>
                <span className="block text-muted">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="font-display text-2xl font-bold">Host tips</h3>
        {TIPS.map(([question, answer]) => (
          <details key={question} className="group rounded-[var(--radius-panel)] border-2 border-line bg-paper px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
              {question}
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-tint text-brand transition-transform group-open:rotate-45" aria-hidden="true">
                <SiteIcon name="plus" className="h-4 w-4" />
              </span>
            </summary>
            <p className="mt-3 text-pretty text-muted">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** The closing push. */
export function OverviewCta() {
  return (
    <section className="flex flex-col items-center gap-5 rounded-[2rem] bg-brand px-6 py-14 text-center text-on-brand" style={{ boxShadow: "0 8px 0 var(--color-brand-edge)" }} aria-labelledby="overview-cta">
      <h2 id="overview-cta" className="font-display text-4xl font-bold text-balance sm:text-5xl">
        Ready to deal the first game?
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
  );
}
