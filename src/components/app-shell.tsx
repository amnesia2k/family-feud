"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";
import { UserMenu } from "@/features/auth/user-menu.tsx";
import { PartyDeckLogo } from "@/features/marketing/partydeck-logo.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

type NavItem = { href: string; label: string; icon: string; exact?: boolean; jump?: boolean };

const NAV: NavItem[] = [
  { href: "/host", label: "Host a game", icon: "home", exact: true },
  { href: "/host/packs", label: "Question packs", icon: "book" },
  { href: "/host/account", label: "Your account", icon: "key", exact: true },
  // A jump link to a section of the account page, so it never shows as the current page.
  { href: "/host/account#display", label: "Display settings", icon: "palette", jump: true },
  { href: "/join", label: "Join a game", icon: "users" },
  { href: "/how-to-play", label: "How to play", icon: "help" },
];

/** Sidebar + top bar frame for the moderator's planning screens. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <div className="app-shell" data-open={open}>
      <aside className="app-sidebar" aria-label="Moderator navigation">
        <p className="app-sidebar-label">Navigation</p>
        <nav>
          {NAV.map((n) => {
            const active = n.jump ? false : n.exact ? pathname === n.href : pathname.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} className="app-nav-link" aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
                <SiteIcon name={n.icon} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <Link href="/how-to-play" className="app-sidebar-card">
          <SiteIcon name="trophy" />
          <span>
            <strong>Fast Money</strong>
            <small>Read the finale rules</small>
          </span>
        </Link>
      </aside>
      <button className="app-scrim" aria-label="Close navigation" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} />
      <div className="app-main">
        <header className="app-topbar">
          <button className="app-menu-btn" aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <SiteIcon name="menu" />
          </button>
          <Link href="/" className="app-brand" aria-label="PartyDeck home">
            <PartyDeckLogo />
          </Link>
          <ModeToggle />
          <UserMenu />
        </header>
        <div className="app-content">{children}</div>
      </div>
    </div>
  );
}

/** Big blue page title with an optional subtitle and action pills, as on the reference builder. */
export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-title-actions">{actions}</div>}
    </div>
  );
}
