"use client";

import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { EmptyState } from "@/components/ui/empty-state.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { COMING_GAMES } from "@/features/games/catalog.ts";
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

      <SurveySaysFeature />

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

      <section aria-labelledby="coming-title" className="flex flex-col gap-4">
        <div>
          <h2 id="coming-title" className="font-display text-2xl font-bold">
            Coming to the deck
          </h2>
          <p className="text-muted">Same join-by-QR flow, new ways to play.</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COMING_GAMES.map((game) => {
            const team = TEAM_STYLE[game.slot];
            return (
              <li key={game.id} className="relative flex flex-col gap-2 overflow-hidden rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5">
                <span className={`grid h-11 w-11 place-items-center rounded-[var(--radius-control)] ${team.fill}`} style={{ boxShadow: `0 var(--piece-edge) 0 ${team.edge}` }}>
                  <TeamShape shape={team.shape} className="h-6 w-6" />
                </span>
                <h3 className="mt-2 font-display text-lg leading-tight font-bold">{game.name}</h3>
                <p className="text-sm text-pretty text-muted">{game.pitch}</p>
                <Chip className="mt-auto self-start">Coming soon</Chip>
              </li>
            );
          })}
        </ul>
      </section>
    </AppShell>
  );
}

/** The one live game, dealt face up: a big card with a peek at the board. */
function SurveySaysFeature() {
  return (
    <section className="relative overflow-hidden rounded-[var(--radius-sheet)] bg-scene text-on-scene" style={{ boxShadow: "0 8px 0 var(--color-scene-screen)" }} aria-labelledby="survey-says-title">
      <TeamShape shape="star" className="absolute -top-6 right-1/3 h-24 w-24 fill-accent opacity-20" />
      <TeamShape shape="circle" className="absolute -bottom-10 -left-8 h-36 w-36 fill-brand opacity-30" />
      <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Chip tone="accent">Live now</Chip>
            <Chip className="!bg-on-scene/15 !text-on-scene">2 teams · 4–40 guests</Chip>
          </div>
          <h2 id="survey-says-title" className="font-display text-4xl leading-none font-bold sm:text-6xl">
            Survey Says
          </h2>
          <p className="max-w-md text-lg text-pretty opacity-85">Two teams race to find the most popular answers to the survey. Buzz in from phones, steal on three strikes, and settle it in Fast Money.</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/host/games/survey-says" className={buttonClass("accent", "lg")}>
              <SiteIcon name="play" className="h-5 w-5" /> Set up a game
            </Link>
            <Link href="/host/packs" className={buttonClass("ghost", "lg", "!text-on-scene hover:!bg-on-scene/10")}>
              <SiteIcon name="book" className="h-5 w-5" /> Question packs
            </Link>
          </div>
        </div>
        <MiniBoard />
      </div>
    </section>
  );
}

const BOARD = [
  { answer: "Pizza", points: 38 },
  { answer: "Jollof rice", points: 24 },
  null,
  { answer: "Cake", points: 12 },
  null,
  null,
];

/** A decorative slice of the TV board: some answers flipped, some still hidden. */
function MiniBoard() {
  return (
    <div aria-hidden="true" className="rotate-1 rounded-[var(--radius-sheet)] bg-scene-screen p-4 sm:p-5">
      <p className="mb-3 text-center font-display text-sm font-bold tracking-wide uppercase opacity-70">Name a food you&apos;d find at every party</p>
      <ol className="grid grid-cols-2 gap-2">
        {BOARD.map((slot, i) => (
          <li
            key={i}
            className={`flex h-12 items-center justify-between rounded-[var(--radius-control)] px-3 font-display font-bold ${slot ? "bg-paper text-ink" : "bg-brand text-on-brand"}`}
          >
            {slot ? (
              <>
                <span className="truncate">{slot.answer}</span>
                <span className="tabular rounded bg-accent px-1.5 text-on-accent">{slot.points}</span>
              </>
            ) : (
              <span className="mx-auto grid h-7 w-7 place-items-center rounded-full bg-on-brand/20">{i + 1}</span>
            )}
          </li>
        ))}
      </ol>
      <div className="mt-3 flex justify-center gap-2">
        {[0, 1].map((i) => (
          <span key={i} className="grid h-9 w-9 place-items-center rounded-[var(--radius-control)] border-2 border-strike font-display text-xl font-bold text-strike">
            ✕
          </span>
        ))}
      </div>
    </div>
  );
}
