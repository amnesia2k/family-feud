"use client";

import { createContext, useContext } from "react";

/**
 * The event guest's token while a game is played inside Event Mode. A game's
 * own join form sends it with `participants.join`, so the phone keeps one
 * token for the night and its places count on the event leaderboard. Null
 * outside an event.
 */
const GuestTokenContext = createContext<string | null>(null);

export const EventGuestTokenProvider = GuestTokenContext.Provider;

export function useEventGuestToken(): string | null {
  return useContext(GuestTokenContext);
}
