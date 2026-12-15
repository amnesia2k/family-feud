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
  return (
    <AdminPanel id="admin-now" title="Now" subtitle="Rooms with activity in the last two hours that haven't finished. Updates live.">
      {!live ? (
        <SkeletonGrid count={5} gridClassName="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" label="Loading live rooms" />
      ) : (
        <>
          <StatRow>
            <StatTile label="Games in play" value={formatCount(live.playing)} />
            <StatTile label="Rooms in the lobby" value={formatCount(live.inLobby)} />
            <StatTile label="Phones connected" value={formatCount(live.phones)} />
            <StatTile label="TVs connected" value={formatCount(live.tvs)} />
            <StatTile label="Hosts running games" value={formatCount(live.hosts)} />
          </StatRow>
          {live.rooms.length === 0 ? (
            <EmptyState icon="sparkle" title="Nothing on right now" body="Rooms show up here as soon as a host opens one." />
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
        </>
      )}
    </AdminPanel>
  );
}
