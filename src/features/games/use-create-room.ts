"use client";

import { useMutation } from "convex/react";
import { useCallback } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

type CreateArgs = { gameId: string; packId?: string; settings?: unknown };

/**
 * Starts a game from a setup page. Sends the browser's time zone (a game
 * started alone gets an event dated in the host's day) and, when the page was
 * opened from an Event Mode event (`?event=<id>`), adds the game to it.
 * The URL is read at click time, so setup pages need no Suspense boundary.
 */
export function useCreateRoom() {
  const create = useMutation(api.rooms.create);
  return useCallback(
    (args: CreateArgs) => {
      const eventId = new URLSearchParams(window.location.search).get("event");
      return create({
        ...args,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...(eventId ? { eventId: eventId as Id<"events"> } : {}),
      });
    },
    [create],
  );
}
