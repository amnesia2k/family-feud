"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { EmptyState } from "@/components/ui/empty-state.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { api } from "../../../convex/_generated/api";

/** Matches the server's event-name limit (convex/model/events.ts). */
const NAME_MAX = 60;

export const SCREEN_LABEL = { welcome: "Welcome screen", game: "Game on", break: "On a break", results: "Final results" } as const;

/** The host's Event Mode events, and a form to start one. */
export function MyEvents() {
  const events = useQuery(api.events.mine, {});
  return (
    <AppShell>
      <PageTitle
        title="Events"
        subtitle="Running a whole night? Start an event: guests join once with one code, play every game you put on, and points add up on one leaderboard."
      />
      <NewEventForm />
      {events === undefined ? (
        <SkeletonGrid count={2} label="Loading your events" />
      ) : events.length === 0 ? (
        <EmptyState icon="sparkle" title="No events yet" body="Name your first event above. You can add games to it as the night goes." />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {events.map((e) => (
            <li key={e.id}>
              <Link
                href={`/host/events/${e.id}`}
                className="group flex h-full flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 transition-[border-color,transform] duration-[var(--duration-quick)] hover:-translate-y-0.5 hover:border-brand"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <RoomCode code={e.code} size="sm" />
                  <Chip tone={e.ended ? "neutral" : e.screen === "results" ? "success" : "brand"}>{e.ended ? "Ended" : SCREEN_LABEL[e.screen]}</Chip>
                </div>
                <p className="font-display text-2xl font-bold">{e.name}</p>
                <span className="mt-auto flex items-center gap-1 self-end font-display font-bold text-brand">
                  Open <SiteIcon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}

function NewEventForm() {
  const create = useMutation(api.events.create);
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const r = await create({ name });
      notify.success("Event ready", { description: "Put the TV link up and let guests scan in." });
      router.push(`/host/events/${r.eventId}`);
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't start the event. Try again."));
      setBusy(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 sm:flex-row sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) void submit();
      }}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <label className="label" htmlFor="event-name">
          New event
        </label>
        <input id="event-name" className="input" placeholder="Tolu's 30th, Office end-of-year party…" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </div>
      <Button type="submit" disabled={!name.trim()} loading={busy} loadingLabel="Starting…" icon={<SiteIcon name="plus" className="h-5 w-5" />}>
        Start event
      </Button>
    </form>
  );
}
