"use client";

import { useQuery } from "convex/react";
import { EmptyState } from "@/components/ui/empty-state.tsx";
import { SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { api } from "../../../convex/_generated/api";
import { AdminPanel, DataTable, formatCount } from "./admin-parts.tsx";

/** Which games and packs get played, from recent rooms. */
export function GamesPanel({ now }: { now: number }) {
  const data = useQuery(api.admin.games, { now });
  const subtitle = data?.capped
    ? `From the latest ${formatCount(data.sampled)} rooms in the last 30 days.`
    : "From every room active in the last 30 days.";

  return (
    <AdminPanel id="admin-games" title="Games" subtitle={subtitle}>
      {!data ? (
        <SkeletonGrid count={2} gridClassName="grid gap-3" itemClassName="h-32 rounded-[var(--radius-control)]" label="Loading games" />
      ) : data.games.length === 0 ? (
        <EmptyState icon="sparkle" title="No games yet" body="Rooms from the last 30 days show up here." />
      ) : (
        <>
          <DataTable
            caption="Games by rooms made"
            head={["Game", "Rooms", "Started", "Finished", "Average length"]}
            rows={data.games.map((g) => [g.name, formatCount(g.rooms), formatCount(g.started), formatCount(g.finished), g.averageMinutes === null ? "–" : `${g.averageMinutes} min`])}
          />
          {data.packs.length > 0 && (
            <DataTable caption="Packs played most" head={["Pack", "Game", "Rooms"]} numbersFrom={2} rows={data.packs.map((p) => [p.name, p.gameName, formatCount(p.rooms)])} />
          )}
          <p className="text-sm text-muted">Start and end times are recorded from Dec 2026, so older rooms count as made but not started.</p>
        </>
      )}
    </AdminPanel>
  );
}
