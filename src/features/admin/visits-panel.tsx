"use client";

import { useQuery } from "convex/react";
import { Avatar } from "@/components/ui/avatar.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { api } from "../../../convex/_generated/api";
import { AdminPanel, formatAgo, formatCount } from "./admin-parts.tsx";

/**
 * Who opened the dashboard: one card per person for the last 30 days, then
 * the latest few visits. The log itself keeps 90 days (a daily clean-up
 * deletes older rows), so it never grows without end.
 */
export function VisitsPanel({ now }: { now: number }) {
  const data = useQuery(api.admin.visits, { now });
  if (!data) return <SkeletonGrid count={2} label="Loading visits" />;

  return (
    <div className="flex flex-col gap-6">
      <AdminPanel id="admin-people" title="People with access" subtitle={`${formatCount(data.total)} visits in the last 30 days.`}>
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.admins.map((a) => (
            <li key={a.clerkId} className="flex items-center gap-3 rounded-[var(--radius-control)] border-2 border-line bg-paper p-4">
              <Avatar name={a.name ?? "?"} seed={a.clerkId} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display font-bold">{a.name ?? "Unknown account"}</span>
                <span className="block truncate text-sm text-muted">{a.email ?? a.clerkId}</span>
                <span className="block text-xs text-muted">Last visit {formatAgo(a.lastAt, now)}</span>
              </span>
              <Chip tone={a.name ? "brand" : "strike"}>
                {formatCount(a.visits)} {a.visits === 1 ? "visit" : "visits"}
              </Chip>
            </li>
          ))}
        </ul>
      </AdminPanel>

      <AdminPanel id="admin-recent" title="Latest visits" subtitle="The log keeps 90 days.">
        <ol className="flex flex-col">
          {data.recent.map((v, i) => (
            <li key={`${v.at}-${i}`} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
              <span className="min-w-0 truncate font-semibold">{v.name ?? v.clerkId}</span>
              <time dateTime={new Date(v.at).toISOString()} title={new Date(v.at).toLocaleString()} className="shrink-0 text-sm text-muted">
                {formatAgo(v.at, now)}
              </time>
            </li>
          ))}
        </ol>
      </AdminPanel>
    </div>
  );
}
