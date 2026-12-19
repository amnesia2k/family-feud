"use client";

import dynamic from "next/dynamic";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import type { PackTools } from "@/platform/pack-tools.ts";
import type { GameScreens } from "@/platform/shells/screens.ts";
import { wordPackFacts } from "./guess-the-word/pack-facts.ts";
import { WordPackPreview } from "./guess-the-word/pack-preview.tsx";
import { quizPackFacts } from "./quiz/pack-facts.ts";
import { QuizPackPreview } from "./quiz/pack-preview.tsx";
import { surveySaysPackFacts } from "./survey-says/pack-facts.ts";
import { SurveySaysPackPreview } from "./survey-says/pack-preview.tsx";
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
  "guess-the-word": {
    Host: dynamic(() => import("./guess-the-word/screens/host-screen.tsx"), { loading: () => <LoadingScreen label="Opening your room" /> }),
    Display: dynamic(() => import("./guess-the-word/screens/display-screen.tsx"), { loading: () => <LoadingScreen label="Setting up the board" tone="dark" /> }),
    Player: dynamic(() => import("./guess-the-word/screens/player-screen.tsx"), { loading: () => <LoadingScreen label="Finding the game" /> }),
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

const openingPack = () => <LoadingScreen label="Opening the pack" />;
// The AI helper loads when its game is picked; say so instead of leaving a gap.
const loadingAiHelper = () => <LoadingScreen variant="inline" label="Loading the AI helper" />;

/**
 * Every game that takes packs, by game id: its pack builder, AI helper, how
 * its pack cards read and its setup-screen preview. The Packs page lists these games in this order.
 * Editors and helpers are their own chunks, loaded when opened.
 */
const PACK_TOOLS: Record<string, PackTools> = {
  "survey-says": {
    describe: surveySaysPackFacts,
    Editor: dynamic(() => import("@/features/packs/pack-editor.tsx").then((m) => m.PackEditor), { loading: openingPack }),
    AiHelper: dynamic(() => import("@/features/packs/survey-says-ai-helper.tsx").then((m) => m.SurveySaysAiHelper), { loading: loadingAiHelper }),
    newPackHint: "Write your own questions, answers and survey counts.",
    Preview: SurveySaysPackPreview,
  },
  "quiz-race": {
    describe: quizPackFacts,
    Editor: dynamic(
      () =>
        import("./quiz/editor/quiz-pack-editor.tsx").then(({ QuizPackEditor }) =>
          function QuizRacePackEditor({ id }: { id: string }) {
            return <QuizPackEditor id={id} gameId="quiz-race" />;
          },
        ),
      { loading: openingPack },
    ),
    AiHelper: dynamic(() => import("./quiz/editor/quiz-ai-helper.tsx").then((m) => m.QuizAiHelper), { loading: loadingAiHelper }),
    newPackHint: "Write multiple-choice questions and mark the right answer.",
    Preview: QuizPackPreview,
  },
  "guess-the-word": {
    describe: wordPackFacts,
    Editor: dynamic(
      () =>
        import("./guess-the-word/editor/word-pack-editor.tsx").then(({ WordPackEditor }) =>
          function GuessTheWordPackEditor({ id }: { id: string }) {
            return <WordPackEditor id={id} gameId="guess-the-word" />;
          },
        ),
      { loading: openingPack },
    ),
    AiHelper: dynamic(() => import("./guess-the-word/editor/word-ai-helper.tsx").then((m) => m.WordAiHelper), { loading: loadingAiHelper }),
    newPackHint: "List words and phrases to describe or act out, one per line.",
    Preview: WordPackPreview,
  },
};

/** The games that take packs, in the order the Packs page shows them. */
export const PACK_GAME_IDS = Object.keys(PACK_TOOLS);

/** A game's pack screens, or null if it has no packs (or this build doesn't know it). */
export function packToolsFor(gameId: string): PackTools | null {
  return PACK_TOOLS[gameId] ?? null;
}
