"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState, useSyncExternalStore } from "react";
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
  const subtitle = event.ended
    ? "This event has ended. The TV shows the final results, and no new guests or games can join. Reopen it if the party carries on."
    : event.started
      ? "The night is on. Run each game from its console; the event bar at the bottom moves everyone to the next one."
      : "Build tonight's lineup, put the TV link up so guests can scan in, then start the event.";
  return (
    <>
      <PageTitle eyebrow={event.ended ? "Event · Ended" : event.started ? "Event · Live" : "Event · Getting ready"} title={event.name} subtitle={subtitle} actions={<EndControl eventId={event.id} name={event.name} ended={event.ended} />} />
      <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
        <JoinPanel eventId={event.id} code={event.code} />
        {event.started || event.ended ? <LivePanel data={data} /> : <StartPanel data={data} />}
      </div>
      <LineupPanel data={data} />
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

/** Before the night: what to do, and the button that starts it. */
function StartPanel({ data }: { data: HostEvent }) {
  const start = useMutation(api.events.start);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const upcoming = data.games.filter((g) => g.status === "upcoming");
  const first = upcoming[0];

  async function go() {
    setBusy(true);
    try {
      const { roomId } = await start({ eventId: data.event.id });
      notify.success("The event has started", { description: "The first game is on the TV and guests' phones are moving to it." });
      router.push(`/host/${roomId}`);
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't start the event."));
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="start-title" className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5">
      <h2 id="start-title" className="font-display text-2xl font-bold">
        Ready to start?
      </h2>
      <ol className="flex flex-col gap-2 text-pretty">
        <Step done={data.games.length > 0}>Add tonight&apos;s games below: pick each game, its pack and its rules, then &ldquo;Add to event&rdquo;.</Step>
        <Step done={data.standings.length > 0}>Open the TV link on the big screen. Guests scan the code and join with a name.</Step>
        <Step done={false}>Start the event. The first game goes on the TV and every phone moves to it.</Step>
      </ol>
      <Button variant="accent" size="lg" className="self-start" disabled={!first} loading={busy} loadingLabel="Starting…" onClick={() => void go()} icon={<SiteIcon name="play" className="h-5 w-5" />}>
        {first ? `Start event with ${first.gameName}` : "Add a game to start"}
      </Button>
    </section>
  );
}

function Step({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <SiteIcon name={done ? "check" : "arrow"} className={`mt-1 h-4 w-4 shrink-0 ${done ? "text-brand" : "text-muted"}`} />
      <span>{children}</span>
    </li>
  );
}

const SCREENS: { screen: Exclude<Screen, "game">; label: string }[] = [
  { screen: "welcome", label: "Welcome & QR" },
  { screen: "break", label: "Break & standings" },
  { screen: "results", label: "Final results" },
];

/** During the night: the game on now, Next game, and the TV's in-between screens. */
function LivePanel({ data }: { data: HostEvent }) {
  const setScreen = useMutation(api.events.setScreen);
  const next = useMutation(api.events.next);
  const router = useRouter();
  const { event } = data;
  const current = data.games.find((g) => g.status === "current");
  const upNext = data.games.find((g) => g.next);

  async function run(action: () => Promise<unknown>, done?: string) {
    try {
      await action();
      if (done) notify.success(done);
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't change the TV."));
    }
  }

  async function goNext() {
    try {
      const { roomId } = await next({ eventId: event.id });
      router.push(`/host/${roomId}`);
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't move on."));
    }
  }

  return (
    <section aria-labelledby="live-title" className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5">
      <h2 id="live-title" className="font-display text-2xl font-bold">
        Now on
      </h2>
      {current ? (
        <div className="flex flex-wrap items-center gap-3">
          <RoomCode code={current.code} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-bold">{current.gameName}</p>
            <p className="text-sm text-muted">{current.label}</p>
          </div>
          <Link href={`/host/${current.id}`} className={buttonClass("primary")}>
            Open its console <SiteIcon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <p className="text-muted">No game is on.</p>
      )}
      {!event.ended && (
        <div className="flex flex-wrap gap-2">
          <Button variant="accent" disabled={!upNext} onClick={() => void goNext()} icon={<SiteIcon name="play" className="h-4 w-4" />}>
            {upNext ? `Next game: ${upNext.gameName}` : "That was the last game"}
          </Button>
          {current && event.screen !== "game" && (
            <Button variant="secondary" onClick={() => void run(() => setScreen({ eventId: event.id, screen: "game" }), "Back to the game")}>
              Back to the game
            </Button>
          )}
        </div>
      )}
      <div>
        <p className="label mb-2">On the TV: {SCREEN_LABEL[event.screen]}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show on the TV">
          {SCREENS.map(({ screen, label }) => (
            <Button
              key={screen}
              size="sm"
              variant={event.screen === screen ? "primary" : "secondary"}
              aria-pressed={event.screen === screen}
              disabled={event.ended && screen !== "results"}
              onClick={() => void run(() => setScreen({ eventId: event.id, screen }))}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}

const STATUS_CHIP = { current: { tone: "brand", label: "On now" }, played: { tone: "success", label: "Played" }, upcoming: { tone: "neutral", label: "Waiting" } } as const;

/** Tonight's games in order: add, reorder, play one next, remove, or open one's console. */
function LineupPanel({ data }: { data: HostEvent }) {
  const move = useMutation(api.events.move);
  const playNext = useMutation(api.events.playNext);
  const removeGame = useMutation(api.events.removeGame);
  const [confirm, dialog] = useConfirm();
  const { event, games } = data;

  async function run(action: () => Promise<unknown>, fallback: string) {
    try {
      await action();
    } catch (e) {
      notify.error(errorMessage(e, fallback));
    }
  }

  async function remove(id: Id<"rooms">, name: string) {
    if (!(await confirm({ title: `Remove ${name}?`, body: "It comes out of tonight's lineup and its room is deleted.", confirmLabel: "Remove", tone: "danger" }))) return;
    await run(() => removeGame({ eventId: event.id, roomId: id }), "Couldn't remove the game.");
  }

  return (
    <section aria-labelledby="games-title" className="flex flex-col gap-3">
      <h2 id="games-title" className="font-display text-2xl font-bold">
        Tonight&apos;s lineup
      </h2>
      {!event.ended && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-muted">Add a game:</span>
          {LIVE_GAMES.map((g) => (
            <Link key={g.id} href={`${g.setupHref}?event=${event.id}`} className={buttonClass("secondary", "sm")}>
              <SiteIcon name="plus" className="h-4 w-4" /> {g.name}
            </Link>
          ))}
        </div>
      )}
      {games.length === 0 ? (
        <EmptyState icon="game" title="No games yet" body="Pick a game above, choose its pack and rules, then press Add to event. Add as many as the night needs." />
      ) : (
        <ol className="flex flex-col gap-2">
          {games.map((g, i) => {
            const chip = g.next && g.status === "upcoming" ? { tone: "accent" as const, label: "Up next" } : STATUS_CHIP[g.status];
            return (
              <li key={g.id} className={`flex flex-wrap items-center gap-3 rounded-[var(--radius-control)] border-2 bg-paper p-3 ${g.status === "current" ? "border-brand" : "border-line"}`}>
                <span className="w-6 text-center font-display text-xl font-bold text-muted tabular">{i + 1}</span>
                {!event.ended && (
                  <span className="flex flex-col">
                    <button type="button" className="rounded px-1 text-muted hover:text-brand disabled:opacity-30" disabled={i === 0} onClick={() => void run(() => move({ eventId: event.id, roomId: g.id, by: -1 }), "Couldn't move it.")} aria-label={`Move ${g.gameName} earlier`}>
                      ▲
                    </button>
                    <button type="button" className="rounded px-1 text-muted hover:text-brand disabled:opacity-30" disabled={i === games.length - 1} onClick={() => void run(() => move({ eventId: event.id, roomId: g.id, by: 1 }), "Couldn't move it.")} aria-label={`Move ${g.gameName} later`}>
                      ▼
                    </button>
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold">{g.gameName}</p>
                  <p className="truncate text-sm text-muted">
                    {g.detail || g.label}
                    {!g.scored && " · doesn't score at events"}
                  </p>
                </div>
                <Chip tone={chip.tone}>{chip.label}</Chip>
                {event.started && !event.ended && g.status === "upcoming" && !g.next && (
                  <Button variant="ghost" size="sm" onClick={() => void run(() => playNext({ eventId: event.id, roomId: g.id }), "Couldn't move it.")}>
                    Play next
                  </Button>
                )}
                {g.status === "upcoming" && g.phase === "lobby" && !event.ended && (
                  <Button variant="ghost" size="sm" onClick={() => void remove(g.id, g.gameName)} aria-label={`Remove ${g.gameName}`} icon={<SiteIcon name="trash" className="h-4 w-4" />} />
                )}
                <Link href={`/host/${g.id}`} className={buttonClass(g.status === "current" ? "primary" : "secondary", "sm")}>
                  {g.status === "upcoming" ? "Settings" : "Console"} <SiteIcon name="arrow" className="h-4 w-4" />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      {dialog}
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
