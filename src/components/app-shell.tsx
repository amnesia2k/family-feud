"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";
import { Avatar } from "@/components/ui/avatar.tsx";
import { PartyDeckLogo } from "@/features/marketing/partydeck-logo.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

interface NavItem {
  href: string;
  label: string;
  icon: string;
  /** Also active on these path prefixes (a game's setup screen belongs to Games). */
  alsoActive?: string[];
}

const MAIN_NAV: NavItem[] = [
  { href: "/host", label: "Home", icon: "home" },
  { href: "/host/games", label: "Games", icon: "game" },
  { href: "/host/events", label: "Events", icon: "sparkle" },
  { href: "/host/rooms", label: "My Rooms", icon: "tv" },
  { href: "/host/packs", label: "Packs", icon: "book" },
  { href: "/host/account", label: "Settings", icon: "settings" },
];

const MORE_NAV: NavItem[] = [
  { href: "/join", label: "Join a game", icon: "users" },
  { href: "/how-to-play", label: "How to play", icon: "help" },
];

function isActive(item: NavItem, pathname: string) {
  if (pathname === item.href) return true;
  // /host is Home: every other host screen has its own item.
  if (item.href === "/host") return false;
  return pathname.startsWith(`${item.href}/`) || (item.alsoActive ?? []).some((p) => pathname.startsWith(p));
}

/** The signed-in host, with the light/dark toggle and sign out, at the foot of the sidebar. */
export function HostCard() {
  const { user } = useUser();
  const { signOut } = useClerk();
  if (!user) return null;
  const name = user.fullName || user.username || "Host";
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-panel)] border-2 border-line bg-paper p-3">
      <Avatar name={name} seed={user.id} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display font-bold">{name}</span>
        <span className="block truncate text-xs text-muted">{user.primaryEmailAddress?.emailAddress}</span>
      </span>
      <ModeToggle className="!h-9 !w-9" />
      <button type="button" className="mode-toggle !h-9 !w-9" onClick={() => signOut({ redirectUrl: "/" })} aria-label="Sign out" title="Sign out">
        <SiteIcon name="logout" />
      </button>
    </div>
  );
}

function NavLinks({ label, items, pathname, onPick }: { label: string; items: NavItem[]; pathname: string; onPick: () => void }) {
  return (
    <nav className="flex flex-col gap-1.5" aria-label={label}>
      {items.map((item) => {
        const active = isActive(item, pathname);
        return (
          <Link key={item.href} href={item.href} className="app-nav-link" aria-current={active ? "page" : undefined} onClick={onPick}>
            <SiteIcon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** The frame for every signed-in host screen: sidebar on desktop, a drawer on phones. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="app-shell felt-table" data-open={open}>
      <aside className="app-sidebar scroll-area" aria-label="Host navigation">
        <Link href="/" className="mb-6 w-fit rounded-xl px-2 pt-2" aria-label="PartyDeck home" onClick={close}>
          <PartyDeckLogo />
        </Link>
        <p className="app-sidebar-label">Host</p>
        <NavLinks label="Host pages" items={MAIN_NAV} pathname={pathname} onPick={close} />
        <p className="app-sidebar-label mt-6">More</p>
        <NavLinks label="More" items={MORE_NAV} pathname={pathname} onPick={close} />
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
          <Link href="/" aria-label="PartyDeck home">
            <PartyDeckLogo />
          </Link>
          <ModeToggle className="ml-auto" />
        </header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}

interface PageTitleProps {
  title: string;
  subtitle?: string;
  /** A small line above the title ("Survey Says", "Settings"). */
  eyebrow?: string;
  actions?: ReactNode;
}

/** A screen's heading: big display title, a line of context and its actions. */
export function PageTitle({ title, subtitle, eyebrow, actions }: PageTitleProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="font-display font-bold text-brand">{eyebrow}</p>}
        <h1 className="font-display text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-lg text-pretty text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
