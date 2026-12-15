"use client";

import { useQuery } from "convex/react";
import { Chip } from "@/components/ui/chip.tsx";
import { EmptyState } from "@/components/ui/empty-state.tsx";
import { SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { api } from "../../../convex/_generated/api";
import { AdminPanel, DataTable, formatAge, formatCount, StatRow, StatTile } from "./admin-parts.tsx";

/** Rooms in play right now, live. */
export function LivePanel({ now }: { now: number }) {
  const live = useQuery(api.admin.live, { now });
  if (!live) return <SkeletonGrid count={4} gridClassName="grid grid-cols-2 gap-4 lg:grid-cols-4" itemClassName="h-32 rounded-[var(--radius-panel)]" label="Loading live rooms" />;

  return (
    <div className="flex flex-col gap-6">
      <StatRow>
        <StatTile icon="play" label="Games in play" value={formatCount(live.playing)} note={`${formatCount(live.inLobby)} more in the lobby`} />
        <StatTile icon="phone" label="Phones connected" value={formatCount(live.phones)} />
        <StatTile icon="tv" label="TVs connected" value={formatCount(live.tvs)} />
        <StatTile icon="crown" label="Hosts running games" value={formatCount(live.hosts)} />
      </StatRow>
      <AdminPanel id="admin-live-rooms" title="Rooms">
        {live.rooms.length === 0 ? (
          <EmptyState icon="tv" title="Nothing on right now" body="Rooms show up here as soon as a host opens one." />
        ) : (
          <DataTable
            caption="Live rooms"
            head={["Game", "Stage", "Running for", "Phones", "TV"]}
            numbersFrom={3}
            rows={live.rooms.map((r) => [
              r.gameName,
              <Chip key="phase" tone={r.phase === "playing" ? "success" : "neutral"}>
                {r.phase === "playing" ? "Playing" : "Lobby"}
              </Chip>,
              r.startedAt ? formatAge(r.startedAt, now) : "Not started",
              formatCount(r.phones),
              r.tv ? "On" : "Off",
            ])}
          />
        )}
      </AdminPanel>
    </div>
  );
}
