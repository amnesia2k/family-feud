"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { HostCard } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { PartyDeckLogo } from "@/features/marketing/partydeck-logo.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

export type AdminSection = "now" | "growth" | "games" | "security";

export const ADMIN_SECTIONS: { id: AdminSection; label: string; icon: string; title: string; subtitle: string }[] = [
  { id: "now", label: "Live now", icon: "bolt", title: "Live now", subtitle: "Rooms with activity in the last two hours that haven't ended. Updates as it happens." },
  { id: "growth", label: "Growth", icon: "users", title: "Growth", subtitle: "New hosts, guests and games, day by day (UTC)." },
  { id: "games", label: "Games", icon: "game", title: "Games", subtitle: "Which games and packs get played, and for how long." },
  { id: "security", label: "Access", icon: "key", title: "Access", subtitle: "Who opened this dashboard. A name you don't recognise means the address or a login leaked." },
];

/**
 * The admin dashboard's frame: the host app's sidebar and drawer (same
 * styles), with the dashboard's sections instead of host pages. Sections
 * switch in place, so the secret address never needs writing into a link.
 */
export function AdminShell({ section, onSection, children }: { section: AdminSection; onSection: (s: AdminSection) => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="app-shell felt-table" data-open={open}>
      <aside className="app-sidebar scroll-area" aria-label="Admin navigation">
        <div className="mb-6 flex items-center gap-2 px-2 pt-2">
          <PartyDeckLogo />
        </div>
        <p className="app-sidebar-label">Admin</p>
        <nav className="flex flex-col gap-1.5" aria-label="Dashboard sections">
          {ADMIN_SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className="app-nav-link text-left"
              aria-current={s.id === section ? "page" : undefined}
              onClick={() => {
                onSection(s.id);
                close();
              }}
            >
              <SiteIcon name={s.icon} />
              {s.label}
            </button>
          ))}
        </nav>
        <p className="app-sidebar-label mt-6">More</p>
        <nav className="flex flex-col gap-1.5" aria-label="More">
          <Link href="/host" className="app-nav-link" onClick={close}>
            <SiteIcon name="home" />
            Host home
          </Link>
        </nav>
        <div className="mt-auto pt-6">
          <HostCard />
        </div>
      </aside>
      <button className="app-scrim" aria-label="Close navigation" tabIndex={open ? 0 : -1} onClick={close} />
      <div className="app-main">
        <header className="app-topbar">
          <button className="app-menu-btn" aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <SiteIcon name="menu" />
          </button>
          <PartyDeckLogo />
          <ModeToggle className="ml-auto" />
        </header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
