"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { notify } from "@/components/toast.tsx";
import { Button } from "@/components/ui/button.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

/**
 * The night's controls, fixed to the bottom of every game console in an
 * Event Mode event: where the night is ("Game 2 of 4"), what's next, and the
 * buttons that move everyone on. Next game takes the host straight to the
 * next game's console, so one screen runs the whole event. On a game that
 * isn't on yet (opened to check its settings) it offers to put it on instead.
 */
export function EventBar({ eventId, roomId }: { eventId: string; roomId: string }) {
  const bar = useQuery(api.events.bar, { eventId });
  const next = useMutation(api.events.next);
  const start = useMutation(api.events.start);
  const setScreen = useMutation(api.events.setScreen);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (!bar) return null;
  const { event } = bar;
  const isCurrent = bar.current?.roomId === roomId;
  const id = event.id as Id<"events">;

  async function run(action: () => Promise<{ roomId?: Id<"rooms"> } | null | void>, fallback: string, done?: string) {
    setBusy(true);
    try {
      const r = await action();
      if (done) notify.success(done);
      if (r && r.roomId && r.roomId !== roomId) router.push(`/host/${r.roomId}`);
    } catch (e) {
      notify.error(errorMessage(e, fallback));
    }
    setBusy(false);
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-brand bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur" role="region" aria-label="Event controls">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-4">
        <Link href={`/host/events/${event.id}`} className="min-w-0 font-display font-bold text-brand hover:underline">
          ← {event.name}
        </Link>
        <span className="text-sm text-muted">
          {event.ended
            ? "Event ended"
            : !event.started
              ? "Not started yet"
              : isCurrent
                ? `Game ${bar.position} of ${bar.total}${bar.next ? ` · Next: ${bar.next.gameName}` : " · Last game"}`
                : `On now: ${bar.current?.gameName ?? "nothing"}`}
        </span>
        <span className="ml-auto flex flex-wrap gap-2">
          {!event.ended && !event.started && (
            <Button size="sm" variant="accent" loading={busy} onClick={() => void run(() => start({ eventId: id }), "Couldn't start the event.", "The event has started")}>
              Start event
            </Button>
          )}
          {!event.ended && event.started && !isCurrent && (
            <Button size="sm" variant="accent" loading={busy} onClick={() => void run(() => setScreen({ eventId: id, screen: "game", roomId: roomId as Id<"rooms"> }), "Couldn't put it on.", "On the TV now")}>
              Put this game on now
            </Button>
          )}
          {!event.ended && event.started && isCurrent && (
            <>
              <Button
                size="sm"
                variant="secondary"
                loading={busy}
                onClick={() => void run(() => setScreen({ eventId: id, screen: event.screen === "break" ? "game" : "break" }), "Couldn't change the TV.")}
              >
                {event.screen === "break" ? "Back to the game" : "Break & standings"}
              </Button>
              {bar.next ? (
                <Button size="sm" variant="accent" loading={busy} onClick={() => void run(() => next({ eventId: id }), "Couldn't move on.")}>
                  Next game: {bar.next.gameName}
                </Button>
              ) : (
                <Button size="sm" variant="accent" loading={busy} onClick={() => void run(() => setScreen({ eventId: id, screen: "results" }), "Couldn't change the TV.", "The TV shows the final results")}>
                  Show final results
                </Button>
              )}
            </>
          )}
        </span>
      </div>
    </div>
  );
}
