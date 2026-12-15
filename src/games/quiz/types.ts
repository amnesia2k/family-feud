// The quiz question-pack format, shared by every quiz game (Quiz Race now,
// Live Trivia in Release 2). Multiple choice: two to four options, one right
// answer. Kept free of any one game's flow so both games read the same packs.

/** Fewest and most options a question may offer. Four is what fits the phone's 2×2 buttons. */
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 4;
/** Shortest and longest answer time a question may set, in seconds. */
export const MIN_SECONDS = 5;
export const MAX_SECONDS = 120;
/** Most questions in one pack: a long party round, and one small read for the list. */
export const MAX_QUESTIONS = 50;
/** Text limits, so a question and its options fit the TV and the phone buttons. */
export const PROMPT_MAX = 200;
export const OPTION_MAX = 80;
export const CATEGORY_MAX = 40;
export const NAME_MAX = 80;
export const DESCRIPTION_MAX = 500;

export interface QuizQuestion {
  id: string;
  prompt: string;
  /** In the order players see them. */
  options: string[];
  /** Index into `options` of the right answer. */
  answer: number;
  /** Answer time for this question; the game's setting when missing. */
  seconds?: number;
  /** A short label ("Afrobeats", "Geography"), shown above the question. */
  category?: string;
}

export interface QuizPack {
  id: string;
  name: string;
  description: string;
  questions: QuizQuestion[];
}

/** One problem the pack editor points out. Errors block play; warnings are advice. */
export interface QuizPackIssue {
  level: "error" | "warning";
  /** The question it is about, or null for the whole pack. */
  questionId: string | null;
  message: string;
}

/** The quiz facts on a pack list row (PackSummary.detail). */
export interface QuizPackDetail {
  questions: number;
  categories: string[];
}
