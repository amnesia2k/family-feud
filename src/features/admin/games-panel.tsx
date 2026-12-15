"use client";

import { useQuery } from "convex/react";
import { EmptyState } from "@/components/ui/empty-state.tsx";
import { SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { api } from "../../../convex/_generated/api";
import { AdminPanel, DataTable, formatCount } from "./admin-parts.tsx";

/** Which games and packs get played, from recent rooms. */
export function GamesPanel({ now }: { now: number }) {
  const data = useQuery(api.admin.games, { now });
  if (!data) return <SkeletonGrid count={2} gridClassName="grid gap-4" itemClassName="h-40 rounded-[var(--radius-panel)]" label="Loading games" />;
  if (data.games.length === 0) return <EmptyState icon="game" title="No games yet" body="Rooms from the last 30 days show up here." />;

  const sample = data.capped ? `From the latest ${formatCount(data.sampled)} rooms in the last 30 days.` : "From every room active in the last 30 days.";
  return (
    <div className="flex flex-col gap-6">
      <AdminPanel id="admin-games-by-game" title="By game" subtitle={sample}>
        <DataTable
          caption="Games by rooms made"
          head={["Game", "Rooms", "Started", "Ended", "Average length"]}
          rows={data.games.map((g) => [g.name, formatCount(g.rooms), formatCount(g.started), formatCount(g.finished), g.averageMinutes === null ? "–" : g.averageMinutes < 1 ? "under 1 min" : `${g.averageMinutes} min`])}
        />
        <p className="text-sm text-muted">Start and end times are recorded from Dec 2026, so older rooms count as made but not started.</p>
      </AdminPanel>
      {data.packs.length > 0 && (
        <AdminPanel id="admin-games-packs" title="Packs played most" subtitle="Hosts' own packs are grouped, never named.">
          <DataTable caption="Packs played most" head={["Pack", "Game", "Rooms"]} numbersFrom={2} rows={data.packs.map((p) => [p.name, p.gameName, formatCount(p.rooms)])} />
        </AdminPanel>
      )}
    </div>
  );
}
