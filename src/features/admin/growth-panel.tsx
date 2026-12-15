"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { FilterTabs } from "@/components/ui/filter-tabs.tsx";
import { SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { api } from "../../../convex/_generated/api";
import { AdminPanel, DailyBars, DataTable, formatCount, StatRow, StatTile } from "./admin-parts.tsx";

type Range = "7" | "30";
const RANGES = [
  { value: "7" as const, label: "7 days" },
  { value: "30" as const, label: "30 days" },
];

const sum = (values: number[] | undefined) => (values ?? []).reduce((a, b) => a + b, 0);

/** Day-by-day counts: hosts, guests and games. Counting began when admin Phase 1 shipped. */
export function GrowthPanel({ now }: { now: number }) {
  const [range, setRange] = useState<Range>("7");
  const growth = useQuery(api.admin.growth, { now, days: range === "7" ? 7 : 30 });

  return (
    <div className="flex flex-col gap-6">
      <FilterTabs label="Period" options={RANGES} value={range} onChange={setRange} />
      {!growth ? (
        <SkeletonGrid count={4} gridClassName="grid grid-cols-2 gap-4 lg:grid-cols-4" itemClassName="h-32 rounded-[var(--radius-panel)]" label="Loading growth" />
      ) : (
        <GrowthBody growth={growth} />
      )}
    </div>
  );
}

type Growth = FunctionReturnType<typeof api.admin.growth>;

function GrowthBody({ growth }: { growth: Growth }) {
  const c = growth.counters;
  const perGame = (kind: "created" | "started" | "finished") =>
    growth.days.map((_, day) => growth.games.reduce((total, g) => total + (c[`rooms.${kind}.${g.id}`]?.[day] ?? 0), 0));
  const made = perGame("created");
  const ended = perGame("finished");
  const guests = c["guests.joined"] ?? [];

  const rows = growth.days
    .map((day, i) => [day, formatCount(c["accounts.created"]?.[i] ?? 0), formatCount(c["join.opened"]?.[i] ?? 0), formatCount(guests[i] ?? 0), formatCount(made[i]), formatCount(ended[i])])
    .reverse();

  return (
    <>
      <StatRow>
        <StatTile icon="crown" label="Hosts, all time" value={`${formatCount(growth.hosts)}${growth.hostsCapped ? "+" : ""}`} note={`${formatCount(sum(c["accounts.created"]))} new, ${formatCount(sum(c["accounts.deleted"]))} left`} />
        <StatTile icon="users" label="Guests joined" value={formatCount(sum(guests))} note={`${formatCount(sum(c["join.opened"]))} opened a join page`} />
        <StatTile icon="game" label="Games made" value={formatCount(sum(made))} note={`${formatCount(sum(perGame("started")))} started`} />
        <StatTile icon="trophy" label="Games ended" value={formatCount(sum(ended))} />
      </StatRow>
      <AdminPanel id="admin-growth-days" title="Day by day" subtitle="Counting started when admin Phase 1 shipped (Dec 2026).">
        <div className="grid gap-6 md:grid-cols-2">
          <DailyBars label="Guests joined" days={growth.days} values={guests} />
          <DailyBars label="Games made" days={growth.days} values={made} />
        </div>
        <DataTable caption="Daily counts, newest first" head={["Day (UTC)", "New hosts", "Join pages opened", "Guests joined", "Games made", "Games ended"]} rows={rows} />
      </AdminPanel>
    </>
  );
}
