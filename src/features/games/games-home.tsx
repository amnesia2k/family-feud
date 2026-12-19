"use client";

import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { LIVE_GAMES, nameList } from "@/features/games/catalog.ts";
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

      <PlatformFeature />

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

/** The platform, dealt face up: what PartyDeck is, with a peek at tonight's lineup on the TV. */
function PlatformFeature() {
  return (
    <section className="relative overflow-hidden rounded-[var(--radius-sheet)] bg-scene text-on-scene" style={{ boxShadow: "0 8px 0 var(--color-scene-screen)" }} aria-labelledby="platform-title">
      <TeamShape shape="star" className="absolute -top-6 right-1/3 h-24 w-24 fill-accent opacity-20" />
      <TeamShape shape="circle" className="absolute -bottom-10 -left-8 h-36 w-36 fill-brand opacity-30" />
      <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Chip tone="accent">
              {LIVE_GAMES.length} {LIVE_GAMES.length === 1 ? "game" : "games"} live
            </Chip>
            <Chip className="!bg-on-scene/15 !text-on-scene">No app for guests</Chip>
          </div>
          <h2 id="platform-title" className="font-display text-4xl leading-none font-bold text-balance sm:text-6xl">
            Your party, on the big screen.
          </h2>
          <p className="max-w-md text-lg text-pretty opacity-85">
            Put a game on the TV, and guests play from their phones in seconds. You run the show from yours. {nameList(LIVE_GAMES)} are ready tonight, with more on the way.
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/host/games" className={buttonClass("accent", "lg")}>
              <SiteIcon name="play" className="h-5 w-5" /> Pick a game
            </Link>
            <Link href="/host/packs" className={buttonClass("ghost", "lg", "!text-on-scene hover:!bg-on-scene/10")}>
              <SiteIcon name="book" className="h-5 w-5" /> Question packs
            </Link>
          </div>
        </div>
        <MiniLineup />
      </div>
    </section>
  );
}

/** A decorative TV: tonight's games, each in its colour and shape, and the code guests scan. */
function MiniLineup() {
  return (
    <div aria-hidden="true" className="rotate-1 rounded-[var(--radius-sheet)] bg-scene-screen p-4 sm:p-5">
      <p className="mb-3 text-center font-display text-sm font-bold tracking-wide uppercase opacity-70">Tonight&apos;s lineup</p>
      <ol className="flex flex-col gap-2">
        {LIVE_GAMES.map((g) => {
          const style = TEAM_STYLE[g.slot];
          return (
            <li key={g.id} className={`flex h-12 items-center gap-3 rounded-[var(--radius-control)] px-3 font-display font-bold ${style.fill}`}>
              <TeamShape shape={style.shape} className="h-5 w-5 shrink-0" />
              <span className="truncate">{g.name}</span>
              <span className="ml-auto shrink-0 truncate text-xs opacity-85">{g.formats}</span>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex items-center justify-center gap-2 font-display text-sm font-bold">
        <SiteIcon name="phone" className="h-5 w-5 opacity-80" />
        <span className="opacity-80">Scan to join</span>
        <span className="rounded-[var(--radius-control)] bg-paper px-2 py-0.5 tracking-widest text-ink">K7QPM</span>
      </div>
    </div>
  );
}
