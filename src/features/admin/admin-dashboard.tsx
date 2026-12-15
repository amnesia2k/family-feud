"use client";

import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { PageTitle } from "@/components/app-shell";
import { api } from "../../../convex/_generated/api";
import { ADMIN_SECTIONS, AdminShell, type AdminSection } from "./admin-shell.tsx";
import { GamesPanel } from "./games-panel.tsx";
import { GrowthPanel } from "./growth-panel.tsx";
import { LivePanel } from "./live-panel.tsx";
import { VisitsPanel } from "./visits-panel.tsx";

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

/** The section in the address's #hash, so a reload or a bookmark opens the same view. */
function useSection(): [AdminSection, (s: AdminSection) => void] {
  const [section, setSection] = useState<AdminSection>(() => {
    if (typeof window === "undefined") return "now";
    const hash = window.location.hash.slice(1);
    return ADMIN_SECTIONS.some((s) => s.id === hash) ? (hash as AdminSection) : "now";
  });
  const choose = (s: AdminSection) => {
    setSection(s);
    window.history.replaceState(null, "", `#${s}`);
  };
  return [section, choose];
}

/** The admin dashboard (docs/admin-plan.md). Only reachable through the proxy's secret path. */
export function AdminDashboard() {
  const now = useMinuteClock();
  const [section, setSection] = useSection();
  const noteVisit = useMutation(api.admin.noteVisit);
  // One log row per page open: dev mode runs effects twice.
  const noted = useRef(false);
  useEffect(() => {
    if (noted.current) return;
    noted.current = true;
    noteVisit().catch(() => {});
  }, [noteVisit]);

  const current = ADMIN_SECTIONS.find((s) => s.id === section)!;
  return (
    <AdminShell section={section} onSection={setSection}>
      <PageTitle eyebrow="Admin" title={current.title} subtitle={current.subtitle} />
      {section === "now" && <LivePanel now={now} />}
      {section === "growth" && <GrowthPanel now={now} />}
      {section === "games" && <GamesPanel now={now} />}
      {section === "security" && <VisitsPanel now={now} />}
    </AdminShell>
  );
}
