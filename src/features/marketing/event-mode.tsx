import Link from "next/link";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";

// Event Mode on the public pages (home and /how-to-play). Plain markup: these
// pages load no Clerk or Convex.

const POINTS = [
  { place: "1st", points: 3 },
  { place: "2nd", points: 2 },
  { place: "3rd", points: 1 },
];

/** A sample of the night's leaderboard, as the TV shows it between games. */
const SAMPLE_BOARD = [
  { name: "Auntie Bisi", points: 8 },
  { name: "Tunde", points: 7 },
  { name: "Zainab", points: 5 },
];

/** The home page's Event Mode section: one code for the whole night. */
export function EventModeSection() {
  return (
    <section id="events" className="scroll-mt-8 px-5 py-20 sm:px-8" aria-labelledby="events-title">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div className="flex flex-col gap-5">
          <p className="font-display font-bold text-brand">Event Mode</p>
          <h2 id="events-title" className="max-w-2xl font-display text-4xl font-bold text-balance sm:text-5xl">
            One code for the whole night.
          </h2>
          <p className="max-w-xl text-lg text-pretty text-muted">
            Running a wedding reception or an office party? Start an event. Guests scan in once, and their phones follow every game you put on: a quiz, then Survey Says, then Guess the Word. Every
            finish earns points, and the TV keeps one leaderboard until you crown the night&apos;s champion.
          </p>
          <ul className="flex flex-col gap-2 text-pretty">
            <Point>Guests join once with a name and avatar. No new code for each game.</Point>
            <Point>You switch the TV between a welcome screen, the game, a break and the final results.</Point>
            <Point>
              Each finished game gives {POINTS.map((p) => `${p.points} for ${p.place}`).join(", ")}. Team games share their place.
            </Point>
          </ul>
          <div className="flex flex-wrap gap-3">
            <Link href="/host/events" className={buttonClass("primary", "lg")}>
              Start an event
            </Link>
            <Link href="/how-to-play#events" className={buttonClass("secondary", "lg")}>
              How events work
            </Link>
          </div>
        </div>
        <SampleBoard />
      </div>
    </section>
  );
}

function Point({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <SiteIcon name="check" className="mt-1 h-5 w-5 shrink-0 text-brand" />
      <span>{children}</span>
    </li>
  );
}

/** A decorative TV between games: the event code and the leaderboard so far. */
function SampleBoard() {
  return (
    <div aria-hidden="true" className="surface-dark -rotate-1 rounded-[var(--radius-sheet)] bg-scene-screen p-6 text-on-scene" style={{ boxShadow: "0 8px 0 var(--color-scene)" }}>
      <div className="flex items-center justify-between gap-3">
        <span className="font-display text-sm font-bold tracking-wide uppercase opacity-70">Ade &amp; Funmi&apos;s wedding</span>
        <RoomCode code="WED24" size="sm" />
      </div>
      <p className="mt-4 font-display text-3xl font-bold">Short break</p>
      <p className="text-sm opacity-80">3 games played · 42 guests</p>
      <ol className="mt-4 flex flex-col gap-2">
        {SAMPLE_BOARD.map((r, i) => (
          <li key={r.name} className="flex items-center gap-3 rounded-[var(--radius-control)] bg-on-scene/10 px-3 py-2 font-display font-bold">
            <span className="w-8 opacity-80">{POINTS[i].place}</span>
            <span className="flex-1">{r.name}</span>
            <span className="text-2xl tabular">{r.points}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const EVENT_STEPS = [
  { title: "Start the event", body: "Open Events in your host menu and give the night a name. You get one join code and a TV link." },
  { title: "Guests scan in once", body: "The TV shows the event's QR code. Guests join with a name and avatar, and keep the page open all night." },
  { title: "Add games as you go", body: "Set up each game from the event. Starting it puts it on the TV and moves every guest's phone into it." },
  { title: "Crown the champion", body: "Between games, show the break screen and the standings. At the end, switch the TV to the final results." },
];

/** /how-to-play's Event Mode chapter. */
export function EventModeGuide() {
  return (
    <section id="events" className="scroll-mt-8" aria-labelledby="events-guide-title">
      <p className="font-display font-bold text-brand">Event Mode</p>
      <h2 id="events-guide-title" className="font-display text-4xl font-bold text-balance">
        A whole night, one leaderboard.
      </h2>
      <p className="mt-3 max-w-3xl text-lg text-pretty text-muted">
        For a party with several games, run them as one event. Each finished game gives 3 points for 1st place, 2 for 2nd and 1 for 3rd. In team games every member gets their team&apos;s place,
        and in Survey Says the points go to the two buzzer phones.
      </p>
      <ol className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {EVENT_STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-6" style={{ boxShadow: "0 6px 0 var(--color-line)" }}>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-brand font-display text-xl font-bold text-on-brand" aria-hidden="true">
              {i + 1}
            </span>
            <h3 className="font-display text-xl font-bold">{s.title}</h3>
            <p className="text-pretty">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
