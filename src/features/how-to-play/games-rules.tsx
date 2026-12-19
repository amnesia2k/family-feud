import Link from "next/link";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { GAMES } from "@/features/games/catalog.ts";
import { GameRulesButton } from "./game-rules-button.tsx";
import { hasRules } from "./game-rules.ts";

/** Every game in the deck. Live games open their rules in a modal; the rest say when. */
export function GamesRules() {
  return (
    <section id="games" className="scroll-mt-6" aria-labelledby="games-rules-title">
      <p className="font-display font-bold text-brand">The games</p>
      <h2 id="games-rules-title" className="font-display text-4xl font-bold text-balance">
        Rules for each game.
      </h2>
      <p className="mt-2 max-w-2xl text-lg text-pretty text-muted">
        Each game has its own rules. Open them here, or from the game&apos;s setup screen when you host. To see how long each game runs and what it needs, browse{" "}
        <Link href="/games" className="font-semibold text-brand underline-offset-4 hover:underline">
          every game
        </Link>
        .
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map((game) => {
          const team = TEAM_STYLE[game.slot];
          const live = Boolean(game.setupHref) && hasRules(game.id);
          return (
            <li key={game.id} className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5" style={{ boxShadow: "0 6px 0 var(--color-line)" }}>
              <div className="flex items-start gap-3">
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-[var(--radius-control)] ${team.fill}`} style={{ boxShadow: `0 3px 0 ${team.edge}` }} aria-hidden="true">
                  <TeamShape shape={team.shape} className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-2xl leading-tight font-bold">{game.name}</h3>
                  <p className="text-sm font-semibold text-muted">{game.players}</p>
                </div>
              </div>
              <p className="flex-1 text-pretty">{game.pitch}</p>
              {live ? (
                <div className="flex flex-wrap gap-2">
                  <GameRulesButton gameId={game.id} className={buttonClass("primary", "md")}>
                    <SiteIcon name="book" className="h-5 w-5" /> How to play
                  </GameRulesButton>
                  <Link href="/host" className={buttonClass("secondary", "md")}>
                    Host it
                  </Link>
                </div>
              ) : (
                <p className="font-display font-bold text-muted">Coming soon. Its rules arrive with it.</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
