"use client";

import dynamic from "next/dynamic";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import type { GameScreens } from "@/platform/shells/screens.ts";
/** Rooms made before M3 have no gameId; they are Survey Says (registry.ts › LEGACY_GAME_ID). Not imported, so the server plugins stay out of the browser bundle. */
const LEGACY_GAME_ID = "survey-says";

/**
 * Every game's screens, by game id: the client half of the registry
 * (registry.ts is the server half). Shells and pages reach a game only
 * through here, and each game's screens are their own chunk.
 */
const SCREENS: Record<string, GameScreens> = {
  "survey-says": {
    Host: dynamic(() => import("./survey-says/screens/host-screen.tsx"), { loading: () => <LoadingScreen label="Opening your room" /> }),
    Display: dynamic(() => import("./survey-says/screens/display-screen.tsx"), { loading: () => <LoadingScreen label="Setting up the board" tone="dark" /> }),
    Player: dynamic(() => import("./survey-says/screens/player-screen.tsx"), { loading: () => <LoadingScreen label="Finding the game" /> }),
  },
  "quiz-race": {
    Host: dynamic(() => import("./quiz-race/screens/host-screen.tsx"), { loading: () => <LoadingScreen label="Opening your room" /> }),
    Display: dynamic(() => import("./quiz-race/screens/display-screen.tsx"), { loading: () => <LoadingScreen label="Setting up the board" tone="dark" /> }),
    Player: dynamic(() => import("./quiz-race/screens/player-screen.tsx"), { loading: () => <LoadingScreen label="Finding the game" /> }),
  },
  // Dev-only test game: the server refuses to create its rooms in production.
  "quick-poll": {
    Host: dynamic(() => import("./quick-poll/screens/host-screen.tsx"), { loading: () => <LoadingScreen label="Opening your room" /> }),
    Display: dynamic(() => import("./quick-poll/screens/display-screen.tsx"), { loading: () => <LoadingScreen label="Setting up the board" tone="dark" /> }),
    Player: dynamic(() => import("./quick-poll/screens/player-screen.tsx"), { loading: () => <LoadingScreen label="Finding the game" /> }),
  },
};

/**
 * A room's screens, or null when this build doesn't know the game (a newer
 * server than the open tab). A missing id is a pre-M3 room: Survey Says.
 */
export function screensFor(gameId: string | undefined): GameScreens | null {
  return SCREENS[gameId ?? LEGACY_GAME_ID] ?? null;
}
