"use client";

import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { LIVE_GAMES } from "@/features/games/catalog.ts";
import { GameGrid } from "@/features/games/game-cards.tsx";
import { RoomGrid } from "@/features/games/room-grid.tsx";
import { api } from "../../../convex/_generated/api";

/** Two rows of rooms; the rest are on My Rooms. */
const HOME_ROOMS = 6;

/** A friendly hello that follows the host's clock, not the server's. */
function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** The signed-in home: the games to start, then the rooms still open. */
export function GamesHome() {
  const { user } = useUser();
  const rooms = useQuery(api.rooms.mine);
  const name = user?.firstName || user?.username;
  // Read the clock once per visit: the greeting and "5 min ago" need not tick.
  const [now] = useState(() => Date.now());

  return (
    <AppShell>
      <header>
        <p className="font-display font-bold text-brand">
          {greeting(new Date(now).getHours())}
          {name ? `, ${name}` : ""}
        </p>
        <h1 className="font-display text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">What are we playing tonight?</h1>
      </header>

      <EventCard />

      <GamesSection />

      <section aria-labelledby="rooms-title" className="flex flex-col gap-4">
        <SectionHeading id="rooms-title" title="Your rooms" subtitle={rooms && rooms.length > 0 ? "Pick up where you left off. Guests stay connected." : undefined} href="/host/rooms" />
        <RoomGrid rooms={rooms?.slice(0, HOME_ROOMS)} now={now} />
      </section>
    </AppShell>
  );
}

/** Every game a host can start tonight; the Games page adds what's coming. */
function GamesSection() {
  return (
    <section aria-labelledby="games-title" className="flex flex-col gap-4">
      <SectionHeading id="games-title" title="Games" subtitle="Pick a game to set up. More are joining the deck." href="/host/games" />
      <GameGrid games={LIVE_GAMES} />
    </section>
  );
}

/** A section title with a "See all" link at the far end. */
function SectionHeading({ id, title, subtitle, href }: { id: string; title: string; subtitle?: string; href: string }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="font-display text-2xl font-bold">
          {title}
        </h2>
        {subtitle && <p className="text-muted">{subtitle}</p>}
      </div>
      <Link href={href} className="flex shrink-0 items-center gap-1 font-display font-bold text-brand hover:underline">
        See all <SiteIcon name="arrow" className="h-4 w-4" />
      </Link>
    </div>
  );
}

/** Event Mode's way in: several games, one code, one leaderboard. */
function EventCard() {
  return (
    <section aria-labelledby="event-card-title" className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-sheet)] border-2 border-brand bg-paper p-5">
      <div className="min-w-0 max-w-2xl">
        <h2 id="event-card-title" className="font-display text-2xl font-bold">
          Running a whole night?
        </h2>
        <p className="text-pretty text-muted">Start an event: guests join once with one code, their phones follow every game, and points add up on one leaderboard.</p>
      </div>
      <Link href="/host/events" className={buttonClass("primary")}>
        <SiteIcon name="sparkle" className="h-5 w-5" /> Run an event
      </Link>
    </section>
  );
}
