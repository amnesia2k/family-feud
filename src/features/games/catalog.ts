import type { TeamSlot } from "@/components/ui/team-palette.ts";

export interface GameInfo {
  id: string;
  name: string;
  pitch: string;
  players: string;
  /** How the room splits up: "Teams", "Solo or teams", ... */
  formats: string;
  /**
   * A typical game with the default settings, so a host can fit it into the
   * night's running order. Live games only: we can't time what isn't built.
   */
  length?: string;
  /** What a guest's phone does during play. */
  phones: string;
  /** What the host brings and does, beyond the big screen every game needs. */
  hostNeeds: string;
  /** Which team colour and shape the game's card wears. */
  slot: TeamSlot;
  /** Where a signed-in host sets the game up. Only live games have one. */
  setupHref?: string;
}

// The facts below follow each game's rules (features/how-to-play/*-rules.tsx
// and the engines' defaults). When a game's rules change, check its entry.

/** Release 1 from docs/platform-plan.md: Survey Says, Quiz Race and Guess the Word are live, the rest are being built. */
export const GAMES: GameInfo[] = [
  {
    id: "survey-says",
    name: "Survey Says",
    pitch: "Two teams race to find the most popular answers. Fast Money decides it.",
    players: "2 teams · 4–40 guests",
    formats: "Teams",
    // Four main rounds, then Fast Money (DEFAULT_RULES).
    length: "30–45 min",
    phones: "One phone per team is the buzzer. The first team to buzz answers first.",
    hostNeeds: "You read each question aloud and reveal the answers from your phone or laptop.",
    slot: 1,
    setupHref: "/host/games/survey-says",
  },
  {
    id: "quiz-race",
    name: "Quiz Race",
    pitch: "Everyone answers on their phone. Fastest right answers climb the board.",
    players: "Everyone on their own phone · up to 100",
    formats: "Solo or teams",
    // A built-in pack is about 14 questions at 20 seconds each, plus reading time and scoreboards.
    length: "10–20 min",
    phones: "Every guest taps the colour and shape of the answer they pick. The first tap counts.",
    hostNeeds: "Your phone shows the right answer and how the room is answering. You move the game on.",
    slot: 2,
    setupHref: "/host/games/quiz-race",
  },
  {
    id: "guess-the-word",
    name: "Guess the Word",
    pitch: "The word is on your phone. Describe it or act it out; your team shouts. The clock is ticking.",
    players: "2–4 teams · up to 100",
    formats: "Teams",
    // Two teams, two rounds, a minute a turn, plus the hand-overs between turns.
    length: "10–25 min",
    phones: "Every guest is dealt into a team. The clue giver's phone shows the word, and only theirs.",
    hostNeeds: "You never see the words either, so you can play too. Fix a call or skip a turn from your phone.",
    slot: 6,
    setupHref: "/host/games/guess-the-word",
  },
  {
    id: "never-have-i-ever",
    name: "Never Have I Ever",
    pitch: "Confess from your phone; the TV keeps the tally. Family-friendly packs too.",
    players: "Everyone at once",
    formats: "Everyone at once",
    phones: "Every guest answers each statement from their own phone.",
    hostNeeds: "Pick a statement pack to suit the room.",
    slot: 5,
  },
  {
    id: "pictionary",
    name: "Pictionary",
    pitch: "Draw on your phone, the room guesses from the big screen.",
    players: "2+ teams",
    formats: "Teams",
    phones: "The artist draws on their phone and the drawing appears on the TV.",
    hostNeeds: "Pick a word pack and the number of teams.",
    slot: 4,
  },
];

export const LIVE_GAMES = GAMES.filter((g) => g.setupHref);
export const COMING_GAMES = GAMES.filter((g) => !g.setupHref);

/** Game names as a sentence list ("A, B and C"), so public copy follows the catalogue instead of going stale. */
export function nameList(games: GameInfo[]): string {
  const names = games.map((g) => g.name);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
