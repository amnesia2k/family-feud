"use client";

import { usePaginatedQuery } from "convex/react";
import { useState } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";
import { FilterTabs, type FilterOption } from "@/components/ui/filter-tabs.tsx";
import { RoomGrid } from "@/features/games/room-grid.tsx";
import { api } from "../../../convex/_generated/api";

/** Rooms per page: four rows of three on a laptop. */
const PAGE_SIZE = 12;

const ALL = "all";

/** Every room the host has made, newest first, with a filter by game and "Show more". */
export function MyRooms() {
  const { results, status, loadMore } = usePaginatedQuery(api.rooms.page, {}, { initialNumItems: PAGE_SIZE });
  const [game, setGame] = useState<string>(ALL);
  // Read the clock once per visit: "5 min ago" need not tick.
  const [now] = useState(() => Date.now());

  const loading = status === "LoadingFirstPage";
  // Filter chips come from the rooms loaded so far, so a game with no rooms never shows.
  const games = [...new Map(results.map((r) => [r.gameId, r.gameName])).entries()];
  const options: FilterOption<string>[] = [
    { value: ALL, label: "All games", count: results.length },
    ...games.map(([id, name]) => ({ value: id, label: name, count: results.filter((r) => r.gameId === id).length })),
  ];
  const shown = game === ALL ? results : results.filter((r) => r.gameId === game);

  return (
    <AppShell>
      <PageTitle title="My Rooms" subtitle="Every room you've set up, newest first. Open one to carry on, or put it back on the TV." />
      {games.length > 1 && <FilterTabs label="Show rooms for" options={options} value={game} onChange={setGame} />}
      <RoomGrid rooms={loading ? undefined : shown} now={now} />
      {status !== "Exhausted" && !loading && (
        <Button variant="secondary" className="self-center" loading={status === "LoadingMore"} loadingLabel="Loading…" onClick={() => loadMore(PAGE_SIZE)} icon={<SiteIcon name="plus" className="h-5 w-5" />}>
          Show more rooms
        </Button>
      )}
    </AppShell>
  );
}
