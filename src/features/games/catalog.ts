import type { TeamSlot } from "@/components/ui/team-palette.ts";

export interface GameInfo {
  id: string;
  name: string;
  pitch: string;
  players: string;
  /** Which team colour and shape the game's card wears. */
  slot: TeamSlot;
  /** Where a signed-in host sets the game up. Only live games have one. */
  setupHref?: string;
}

/** Release 1 from docs/platform-plan.md: Survey Says, Quiz Race and Guess the Word are live, the rest are being built. */
export const GAMES: GameInfo[] = [
  { id: "survey-says", name: "Survey Says", pitch: "Two teams race to find the most popular answers. Fast Money decides it.", players: "2 teams · 4–40 guests", slot: 1, setupHref: "/host/games/survey-says" },
  { id: "quiz-race", name: "Quiz Race", pitch: "Everyone answers on their phone. Fastest right answers climb the board.", players: "Everyone on their own phone · up to 100", slot: 2, setupHref: "/host/games/quiz-race" },
  { id: "guess-the-word", name: "Guess the Word", pitch: "The word is on your phone. Describe it or act it out; your team shouts. The clock is ticking.", players: "2–4 teams · up to 100", slot: 6, setupHref: "/host/games/guess-the-word" },
  { id: "never-have-i-ever", name: "Never Have I Ever", pitch: "Confess from your phone; the TV keeps the tally. Family-friendly packs too.", players: "Everyone at once", slot: 5 },
  { id: "pictionary", name: "Pictionary", pitch: "Draw on your phone, the room guesses from the big screen.", players: "2+ teams", slot: 4 },
];

export const LIVE_GAMES = GAMES.filter((g) => g.setupHref);
export const COMING_GAMES = GAMES.filter((g) => !g.setupHref);

/** Game names as a sentence list ("A, B and C"), so public copy follows the catalogue instead of going stale. */
export function nameList(games: GameInfo[]): string {
  const names = games.map((g) => g.name);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
