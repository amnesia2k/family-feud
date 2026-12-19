import Link from "next/link";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { COMING_GAMES, GAMES, LIVE_GAMES, nameList } from "@/features/games/catalog.ts";

/** The games as a hand of cards: the live ones to play tonight, more being dealt. */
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
          <p className="max-w-md text-pretty text-muted">
            {nameList(LIVE_GAMES)} are ready to play tonight.
            {COMING_GAMES.length > 0 && ` ${nameList(COMING_GAMES)} join the deck next.`} Every game uses the same join-by-QR flow.
          </p>
        </div>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {GAMES.map((game, i) => {
            const team = TEAM_STYLE[game.slot];
            // From the public page every live game goes through /host: sign in first, then the games.
            const live = Boolean(game.setupHref);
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
                    <span className="rounded-full border border-current/40 px-2.5 py-0.5 font-display text-xs font-bold">Coming soon</span>
                  )}
                </div>
                <h3 className="mt-4 font-display text-2xl leading-tight font-bold">{game.name}</h3>
                <p className="relative text-pretty">{game.pitch}</p>
                <p className="relative mt-auto pt-2 font-display text-sm font-bold">{game.players}</p>
              </article>
            );
            return (
              <li key={game.id}>
                {live ? (
                  <Link href="/host" className="block h-full rounded-[var(--radius-sheet)]" aria-label={`${game.name}: host a game`}>
                    {card}
                  </Link>
                ) : (
                  card
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-center">
          <p className="text-pretty text-muted">How long each game runs, what the phones do and what you need as host.</p>
          <Link href="/games" className={buttonClass("secondary", "md")}>
            See every game <SiteIcon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
