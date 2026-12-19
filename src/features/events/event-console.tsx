"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { use, useSyncExternalStore } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { Button, buttonClass } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { useConfirm } from "@/components/ui/confirm-dialog.tsx";
import { EmptyState } from "@/components/ui/empty-state.tsx";
import { QrCard } from "@/components/ui/qr-card.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { ErrorPanel, SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { TeamAvatarGlyph } from "@/components/ui/team-avatar.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import { LIVE_GAMES } from "@/features/games/catalog.ts";
import { useCopy } from "@/features/host-console/use-copy.ts";
import { ordinal } from "@/platform/leaderboard.ts";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { SCREEN_LABEL } from "./my-events.tsx";

type HostEvent = Extract<FunctionReturnType<typeof api.events.hostEvent>, { status: "ok" }>;
type Screen = HostEvent["event"]["screen"];

const noopSubscribe = () => () => {};

/**
 * The host's console for one event: the TV link and QR code, what the TV
 * shows, the night's games (start one, or put an earlier one back up), and
 * the leaderboard with the guest list.
 */
export function EventConsole({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const result = useQuery(api.events.hostEvent, { eventId: id });

  return (
    <AppShell>
      {result === undefined ? (
        <SkeletonGrid count={3} label="Loading the event" />
      ) : result.status !== "ok" ? (
        <ErrorPanel title="Event not found" body="This event doesn't exist, or it belongs to another host." action={<Link href="/host/events" className={buttonClass("primary")}>Your events</Link>} />
      ) : (
        <Console data={result} />
      )}
    </AppShell>
  );
}

function Console({ data }: { data: HostEvent }) {
  const { event } = data;
  return (
    <>
      <PageTitle
        eyebrow={event.ended ? "Event · Ended" : "Event"}
        title={event.name}
        subtitle={
          event.ended
            ? "This event has ended. The TV shows the final results, and no new guests or games can join. Reopen it if the party carries on."
            : "Guests join once with this code. Start each game from here and their phones follow along."
        }
        actions={<EndControl eventId={event.id} name={event.name} ended={event.ended} />}
      />
      <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
        <JoinPanel eventId={event.id} code={event.code} />
        <ScreenPanel data={data} />
      </div>
      <GamesPanel data={data} />
      <GuestsPanel data={data} />
    </>
  );
}

/** End the event (with a check first), or reopen an ended one. */
function EndControl({ eventId, name, ended }: { eventId: Id<"events">; name: string; ended: boolean }) {
  const end = useMutation(api.events.end);
  const reopen = useMutation(api.events.reopen);
  const [confirm, dialog] = useConfirm();

  async function run(action: "end" | "reopen") {
    if (action === "end") {
      const ok = await confirm({
        title: `End ${name}?`,
        body: "The TV switches to the final results and no new guests or games can join. Games still running can finish. You can reopen it later.",
        confirmLabel: "End event",
        tone: "danger",
      });
      if (!ok) return;
    }
    try {
      await (action === "end" ? end({ eventId }) : reopen({ eventId }));
      notify.success(action === "end" ? "Event ended" : "Event reopened", { description: action === "end" ? "The TV is showing the final results." : "The TV is on the break screen." });
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't update the event."));
    }
  }

  return (
    <>
      {ended ? (
        <Button variant="secondary" onClick={() => void run("reopen")}>
          Reopen event
        </Button>
      ) : (
        <Button variant="danger" onClick={() => void run("end")}>
          End event
        </Button>
      )}
      {dialog}
    </>
  );
}

function JoinPanel({ eventId, code }: { eventId: string; code: string }) {
  const join = useJoinLink(code);
  const origin = useSyncExternalStore(noopSubscribe, () => location.origin, () => "");
  const tvUrl = `${origin}/display/event/${eventId}`;
  const { copied, copy } = useCopy();
  return (
    <section aria-label="Join and TV links" className="flex flex-col items-center gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5">
      <RoomCode code={code} />
      <QrCard svg={join?.qrSvg ?? null} caption="Scan to join the party" url={join?.joinUrl} />
      <div className="flex flex-wrap justify-center gap-2">
        <a href={tvUrl} target="_blank" rel="noopener" className={buttonClass("primary", "sm")}>
          <SiteIcon name="tv" className="h-4 w-4" /> Open the TV
        </a>
        <Button variant="secondary" size="sm" onClick={() => copy(tvUrl, "tv")} icon={<SiteIcon name="copy" className="h-4 w-4" />}>
          {copied === "tv" ? "Copied!" : "Copy TV link"}
        </Button>
      </div>
    </section>
  );
}

const SCREENS: { screen: Screen; hint: string }[] = [
  { screen: "welcome", hint: "The QR code and who has joined." },
  { screen: "game", hint: "The board of the game on now." },
  { screen: "break", hint: "A break card, with the standings so far." },
  { screen: "results", hint: "The night's champion and the final board." },
];

function ScreenPanel({ data }: { data: HostEvent }) {
  const setScreen = useMutation(api.events.setScreen);
  const { event } = data;
  const hasGame = data.games.some((g) => g.current);

  async function show(screen: Screen) {
    try {
      await setScreen({ eventId: event.id, screen });
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't change the TV."));
    }
  }

  return (
    <section aria-labelledby="screen-title" className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5">
      <h2 id="screen-title" className="font-display text-2xl font-bold">
        On the TV
      </h2>
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="What the TV shows">
        {SCREENS.map(({ screen, hint }) => {
          const on = event.screen === screen;
          const disabled = (screen === "game" && !hasGame) || (event.ended && screen !== "results");
          return (
            <button
              key={screen}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={() => void show(screen)}
              className={`flex flex-col items-start gap-1 rounded-[var(--radius-control)] border-2 p-3 text-left transition-colors disabled:opacity-50 ${on ? "border-brand bg-brand text-on-brand" : "border-line hover:border-brand"}`}
            >
              <span className="font-display text-lg font-bold">{SCREEN_LABEL[screen]}</span>
              <span className={`text-sm ${on ? "" : "text-muted"}`}>{event.ended && screen !== "results" ? "Reopen the event first." : disabled ? "Start a game first." : hint}</span>
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted">Starting a game puts it on the TV and moves every guest&apos;s phone to it.</p>
    </section>
  );
}

function GamesPanel({ data }: { data: HostEvent }) {
  const setScreen = useMutation(api.events.setScreen);
  const { event } = data;

  async function putOn(roomId: Id<"rooms">) {
    try {
      await setScreen({ eventId: event.id, screen: "game", roomId });
      notify.success("On the TV now");
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't change the TV."));
    }
  }

  return (
    <section aria-labelledby="games-title" className="flex flex-col gap-3">
      <h2 id="games-title" className="font-display text-2xl font-bold">
        Tonight&apos;s games
      </h2>
      {!event.ended && (
      <div className="flex flex-wrap gap-2">
        {LIVE_GAMES.map((g) => (
          <Link key={g.id} href={`${g.setupHref}?event=${event.id}`} className={buttonClass("secondary", "sm")}>
            <SiteIcon name="plus" className="h-4 w-4" /> {g.name}
          </Link>
        ))}
      </div>
      )}
      {data.games.length === 0 ? (
        <EmptyState icon="game" title="No games yet" body="Pick a game above to set it up. It goes on the TV as soon as you start it." />
      ) : (
        <ol className="flex flex-col gap-2">
          {data.games.map((g) => (
            <li key={g.id} className={`flex flex-wrap items-center gap-3 rounded-[var(--radius-control)] border-2 bg-paper p-3 ${g.current ? "border-brand" : "border-line"}`}>
              <RoomCode code={g.code} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold">{g.gameName}</p>
                <p className="truncate text-sm text-muted">
                  {g.label}
                  {g.detail ? ` · ${g.detail}` : ""}
                  {!g.scored && " · doesn't score at events"}
                </p>
              </div>
              {g.current && <Chip tone="brand">On now</Chip>}
              {!g.current && !event.ended && (
                <Button variant="ghost" size="sm" onClick={() => void putOn(g.id)}>
                  Put on TV
                </Button>
              )}
              <Link href={`/host/${g.id}`} className={buttonClass("primary", "sm")}>
                Console <SiteIcon name="arrow" className="h-4 w-4" />
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function GuestsPanel({ data }: { data: HostEvent }) {
  const remove = useMutation(api.events.removeGuest);
  const [confirm, dialog] = useConfirm();
  const { standings, event } = data;

  async function drop(guestId: Id<"eventGuests">, name: string) {
    if (!(await confirm({ title: `Remove ${name}?`, body: "Their phone leaves the event and their points come off the board.", confirmLabel: "Remove", tone: "danger" }))) return;
    try {
      await remove({ eventId: event.id, guestId });
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't remove the guest."));
    }
  }

  return (
    <section aria-labelledby="guests-title" className="flex flex-col gap-3">
      <h2 id="guests-title" className="font-display text-2xl font-bold">
        Leaderboard · {standings.length} {standings.length === 1 ? "guest" : "guests"}
      </h2>
      <p className="text-sm text-muted">Each finished game gives 3 points for 1st, 2 for 2nd and 1 for 3rd. Team games give each member their team&apos;s place.</p>
      {standings.length === 0 ? (
        <EmptyState icon="users" title="No guests yet" body="Put the TV link up: guests scan the code and join with a name." />
      ) : (
        <ol className="flex flex-col gap-1.5">
          {standings.map((s) => (
            <li key={s.guestId} className="flex items-center gap-3 rounded-[var(--radius-control)] border-2 border-line bg-paper px-3 py-2">
              <span className="w-10 shrink-0 font-display font-bold tabular">{ordinal(s.rank)}</span>
              <span className="min-w-0 flex-1 truncate font-bold">
                <TeamAvatarGlyph avatar={s.avatar} className="mr-1.5" />
                {s.name}
              </span>
              <span className="font-display text-xl font-bold tabular">{s.points}</span>
              <Button variant="ghost" size="sm" onClick={() => void drop(s.guestId, s.name)} aria-label={`Remove ${s.name}`} icon={<SiteIcon name="trash" className="h-4 w-4" />} />
            </li>
          ))}
        </ol>
      )}
      {dialog}
    </section>
  );
}
