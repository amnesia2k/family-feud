"use client";

import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import { api } from "../../../convex/_generated/api";
import { AdminPanel, DataTable } from "./admin-parts.tsx";
import { GamesPanel } from "./games-panel.tsx";
import { GrowthPanel } from "./growth-panel.tsx";
import { LivePanel } from "./live-panel.tsx";

const MINUTE_MS = 60_000;

/**
 * The clock the panels ask with, on the minute. Convex reruns a query only
 * when its data changes, so the panels send the time to move "the last two
 * hours" along; whole minutes keep the args, and so the subscription, steady.
 */
function useMinuteClock(): number {
  const [now, setNow] = useState(() => Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS);
  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS), MINUTE_MS / 4);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** The admin dashboard (docs/admin-plan.md). Only reachable through the proxy's secret path. */
export function AdminDashboard() {
  const now = useMinuteClock();
  const noteVisit = useMutation(api.admin.noteVisit);
  // One log row per page open: dev mode runs effects twice.
  const noted = useRef(false);
  useEffect(() => {
    if (noted.current) return;
    noted.current = true;
    noteVisit().catch(() => {});
  }, [noteVisit]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="font-display font-bold text-brand">Admin</p>
          <h1 className="font-display text-4xl leading-tight font-bold tracking-tight">How the platform is doing</h1>
        </div>
        <ModeToggle />
      </header>
      <LivePanel now={now} />
      <GrowthPanel now={now} />
      <GamesPanel now={now} />
      <VisitsPanel />
    </main>
  );
}

/** Who opened this page lately: a visit nobody expected means the path or a login leaked. */
function VisitsPanel() {
  const visits = useQuery(api.admin.visits, {});
  if (!visits) return null;
  return (
    <AdminPanel id="admin-visits" title="Recent admin visits" subtitle="If you don't recognise one, change PARTYDECK_ADMIN_PATH and check the admin list.">
      <DataTable
        caption="Recent admin visits"
        head={["When", "Who", "Email", "Clerk user"]}
        numbersFrom={4}
        rows={visits.map((v) => [new Date(v.at).toLocaleString(), v.name ?? "Unknown account", v.email ?? "–", <span key="id" className="text-muted">{v.clerkId}</span>])}
      />
    </AdminPanel>
  );
}
