"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { FilterTabs } from "@/components/ui/filter-tabs.tsx";
import { SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { api } from "../../../convex/_generated/api";
import { AdminPanel, DataTable, formatCount, StatRow, StatTile } from "./admin-parts.tsx";

type Range = "7" | "30";
const RANGES = [
  { value: "7" as const, label: "7 days" },
  { value: "30" as const, label: "30 days" },
];

const sum = (values: number[] | undefined) => (values ?? []).reduce((a, b) => a + b, 0);

/** Day-by-day counts: hosts, guests and games. Counting began when Phase 1 shipped. */
export function GrowthPanel({ now }: { now: number }) {
  const [range, setRange] = useState<Range>("7");
  const growth = useQuery(api.admin.growth, { now, days: range === "7" ? 7 : 30 });

  return (
    <AdminPanel
      id="admin-growth"
      title="Growth"
      subtitle="Daily counts in UTC. Counting started when admin Phase 1 shipped (Dec 2026)."
      action={<FilterTabs label="Period" options={RANGES} value={range} onChange={setRange} />}
    >
      {!growth ? (
        <SkeletonGrid count={5} gridClassName="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" label="Loading growth" />
      ) : (
        <GrowthBody growth={growth} />
      )}
    </AdminPanel>
  );
}

type Growth = FunctionReturnType<typeof api.admin.growth>;

function GrowthBody({ growth }: { growth: Growth }) {
  const c = growth.counters;
  const perGame = (kind: "created" | "started" | "finished", day: number | null) =>
    growth.games.reduce((total, g) => {
      const series = c[`rooms.${kind}.${g.id}`] ?? [];
      return total + (day === null ? sum(series) : (series[day] ?? 0));
    }, 0);

  const rows = growth.days
    .map((day, i) => [day, formatCount(c["accounts.created"]?.[i] ?? 0), formatCount(c["join.opened"]?.[i] ?? 0), formatCount(c["guests.joined"]?.[i] ?? 0), formatCount(perGame("created", i)), formatCount(perGame("finished", i))])
    .reverse();

  return (
    <>
      <StatRow>
        <StatTile label="Hosts, all time" value={`${formatCount(growth.hosts)}${growth.hostsCapped ? "+" : ""}`} />
        <StatTile label="New hosts" value={formatCount(sum(c["accounts.created"]))} note={`${formatCount(sum(c["accounts.deleted"]))} deleted their account`} />
        <StatTile label="Guests joined" value={formatCount(sum(c["guests.joined"]))} note={`${formatCount(sum(c["join.opened"]))} opened a join page`} />
        <StatTile label="Games made" value={formatCount(perGame("created", null))} />
        <StatTile label="Games finished" value={formatCount(perGame("finished", null))} note={`${formatCount(perGame("started", null))} started`} />
      </StatRow>
      <DataTable caption="Daily counts, newest first" head={["Day (UTC)", "New hosts", "Join pages opened", "Guests joined", "Games made", "Games finished"]} rows={rows} />
    </>
  );
}
