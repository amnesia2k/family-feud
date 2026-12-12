import Link from "next/link";
import { Chip } from "@/components/ui/chip.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE, type TeamSlot } from "@/components/ui/team-palette.ts";

interface GameCard {
  name: string;
  pitch: string;
  players: string;
  slot: TeamSlot;
  /** Only live games link anywhere. */
  href?: string;
}

/** Release 1 from docs/platform-plan.md: Survey Says is live, the rest are being built. */
const GAMES: GameCard[] = [
  { name: "Survey Says", pitch: "Two teams race to find the most popular answers. Fast Money decides it.", players: "2 teams · 4–40 guests", slot: 1, href: "/host" },
  { name: "Quiz Race", pitch: "Everyone answers on their phone. Fastest right answers climb the board.", players: "Solo or teams · up to 100", slot: 2 },
  { name: "Heads Up & Charades", pitch: "The word is on your phone. Your team shouts. The clock is ticking.", players: "2+ teams", slot: 6 },
  { name: "Never Have I Ever", pitch: "Confess from your phone; the TV keeps the tally. Family-friendly packs too.", players: "Everyone at once", slot: 5 },
  { name: "Pictionary", pitch: "Draw on your phone, the room guesses from the big screen.", players: "2+ teams", slot: 4 },
];

/** The games as a hand of cards: one to play tonight, more being dealt. */
export function GameDeck() {
  return (
    <section id="games" className="scroll-mt-8 px-5 py-20 sm:px-8" aria-labelledby="games-title">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-display font-bold text-brand">The deck</p>
            <h2 id="games-title" className="font-display text-4xl font-bold text-balance sm:text-5xl">
              One room. A whole deck of games.
            </h2>
          </div>
          <p className="max-w-md text-pretty text-muted">Start with Survey Says tonight. Quizzes, charades, drawing and confession games are joining the deck, all with the same join-by-QR flow.</p>
        </div>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {GAMES.map((game, i) => {
            const team = TEAM_STYLE[game.slot];
            const live = Boolean(game.href);
            const card = (
              <article
                className={`deck-card group relative flex h-full flex-col gap-3 overflow-hidden rounded-[var(--radius-sheet)] p-5 ${team.fill}`}
                style={{ boxShadow: `0 6px 0 ${team.edge}`, ["--tilt" as string]: `${(i - 2) * 1.5}deg` }}
              >
                <TeamShape shape={team.shape} className="absolute -right-6 -bottom-6 h-32 w-32 opacity-20 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12" />
                <div className="flex items-center justify-between">
                  <TeamShape shape={team.shape} className="h-8 w-8" />
                  {live ? (
                    <Chip tone="neutral" className="!bg-paper !text-ink">
                      Play now
                    </Chip>
                  ) : (
                    <span className="rounded-full border border-current/40 px-2.5 py-0.5 font-display text-xs font-bold opacity-90">Coming soon</span>
                  )}
                </div>
                <h3 className="mt-4 font-display text-2xl leading-tight font-bold">{game.name}</h3>
                <p className="relative text-pretty opacity-90">{game.pitch}</p>
                <p className="relative mt-auto pt-2 font-display text-sm font-bold opacity-80">{game.players}</p>
              </article>
            );
            return (
              <li key={game.name}>
                {live ? (
                  <Link href={game.href!} className="block h-full rounded-[var(--radius-sheet)]" aria-label={`${game.name}: host a game`}>
                    {card}
                  </Link>
                ) : (
                  card
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
