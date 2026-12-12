"use client";

import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { Chip } from "@/components/ui/chip.tsx";
import { EmptyState } from "@/components/ui/empty-state.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { GAMES, type GameInfo } from "@/features/games/catalog.ts";
import { RoomCard } from "@/features/games/room-card.tsx";
import { api } from "../../../convex/_generated/api";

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

      <GamesSection />

      <section aria-labelledby="rooms-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="rooms-title" className="font-display text-2xl font-bold">
            Your rooms
          </h2>
          {rooms && rooms.length > 0 && <p className="text-sm text-muted">Pick up where you left off. Guests stay connected.</p>}
        </div>
        {rooms === undefined ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-[var(--radius-sheet)] bg-surface-tint" />
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <EmptyState icon="tv" title="No rooms yet" body="Set up Survey Says and your room will wait here, ready to put on the TV." />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <li key={room.id}>
                <RoomCard room={room} now={now} />
              </li>
            ))}
          </ul>
        )}
      </section>

    </AppShell>
  );
}

/**
 * Every game in the deck, in catalogue order: Survey Says first. A game
 * becomes playable the moment it has a setup page (`setupHref` in
 * catalog.ts), so new games join this grid without touching this file.
 */
function GamesSection() {
  return (
    <section aria-labelledby="games-title" className="flex flex-col gap-4">
      <div>
        <h2 id="games-title" className="font-display text-2xl font-bold">
          Games
        </h2>
        <p className="text-muted">Pick a game to set up. More are joining the deck.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map((game) => (
          <li key={game.id}>{game.setupHref ? <LiveGameCard game={game} href={game.setupHref} /> : <ComingGameCard game={game} />}</li>
        ))}
      </ul>
    </section>
  );
}

/** A game you can play tonight: the whole card is the way in. */
function LiveGameCard({ game, href }: { game: GameInfo; href: string }) {
  const team = TEAM_STYLE[game.slot];
  return (
    <Link
      href={href}
      className={`group relative flex h-full min-h-60 flex-col gap-3 overflow-hidden rounded-[var(--radius-sheet)] p-6 transition-transform duration-[var(--duration-quick)] hover:-translate-y-1 ${team.fill}`}
      style={{ boxShadow: `0 6px 0 ${team.edge}` }}
    >
      <TeamShape shape={team.shape} className="absolute -right-8 -bottom-8 h-36 w-36 opacity-20 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12" />
      <div className="relative flex items-center justify-between gap-2">
        <TeamShape shape={team.shape} className="h-9 w-9" />
        <span className="rounded-full bg-paper px-2.5 py-0.5 font-display text-xs font-bold text-ink">Live now</span>
      </div>
      <h3 className="relative mt-3 font-display text-3xl leading-tight font-bold">{game.name}</h3>
      <p className="relative text-pretty">{game.pitch}</p>
      <div className="relative mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
        <span className="font-display text-sm font-bold">{game.players}</span>
        <span className="flex items-center gap-1.5 rounded-[var(--radius-control)] bg-paper px-4 py-2 font-display font-bold text-ink">
          <SiteIcon name="play" className="h-4 w-4" /> Set up
        </span>
      </div>
    </Link>
  );
}

/** A game still being built: shown so hosts know what's coming, not clickable. */
function ComingGameCard({ game }: { game: GameInfo }) {
  const team = TEAM_STYLE[game.slot];
  return (
    <div className="flex h-full min-h-60 flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-dashed border-line bg-paper p-6">
      <div className="flex items-center justify-between gap-2">
        <span className={`grid h-11 w-11 place-items-center rounded-[var(--radius-control)] ${team.fill}`} style={{ boxShadow: `0 var(--piece-edge) 0 ${team.edge}` }}>
          <TeamShape shape={team.shape} className="h-6 w-6" />
        </span>
        <Chip>Coming soon</Chip>
      </div>
      <h3 className="mt-3 font-display text-xl leading-tight font-bold">{game.name}</h3>
      <p className="text-sm text-pretty text-muted">{game.pitch}</p>
      <p className="mt-auto pt-2 font-display text-sm font-bold text-muted">{game.players}</p>
    </div>
  );
}
