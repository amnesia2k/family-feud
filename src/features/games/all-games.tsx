import { AppShell, PageTitle } from "@/components/app-shell";
import { COMING_GAMES, LIVE_GAMES } from "@/features/games/catalog.ts";
import { GameGrid } from "@/features/games/game-cards.tsx";

/** Every game in the deck: the ones you can play tonight, then what's coming. */
export function AllGames() {
  return (
    <AppShell>
      <PageTitle title="Games" subtitle="Pick a game to set up. Guests join from their phones and the board goes on your TV." />
      <section aria-labelledby="live-games" className="flex flex-col gap-4">
        <h2 id="live-games" className="font-display text-2xl font-bold">
          Play tonight
        </h2>
        <GameGrid games={LIVE_GAMES} />
      </section>
      {COMING_GAMES.length > 0 && (
        <section aria-labelledby="coming-games" className="flex flex-col gap-4">
          <h2 id="coming-games" className="font-display text-2xl font-bold">
            Coming soon
          </h2>
          <GameGrid games={COMING_GAMES} />
        </section>
      )}
    </AppShell>
  );
}
