// The quiz question-pack format, shared by every quiz game (Quiz Race now,
// Live Trivia in Release 2). A question is multiple choice (two to four
// options) or true/false; one or more options can be right. Kept free of any
// one game's flow so both games read the same packs.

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

/** "quiz": two to four options. "truefalse": exactly True and False. */
export type QuestionKind = "quiz" | "truefalse";
export const TRUE_FALSE_OPTIONS = ["True", "False"] as const;

/** How much a question counts: the usual, twice the usual, or nothing (a warm-up or a poll). */
export const POINTS_MODES = ["standard", "double", "none"] as const;
export type PointsMode = (typeof POINTS_MODES)[number];
export const POINTS_MULTIPLIER: Record<PointsMode, number> = { standard: 1, double: 2, none: 0 };

export interface QuizQuestion {
  id: string;
  /** "quiz" when missing. */
  kind?: QuestionKind;
  prompt: string;
  /** In the order players see them. A picture answer may leave its text empty. */
  options: string[];
  /** Indexes into `options` of every right answer: at least one. */
  answers: number[];
  /** Answer time for this question; the game's setting when missing. */
  seconds?: number;
  /** "standard" when missing. */
  points?: PointsMode;
  /** A short label ("Afrobeats", "Geography"), shown above the question. */
  category?: string;
  /** A picture shown with the question (an image ID, see platform/images.ts). */
  image?: string;
  /** A picture per option, by position; null where an option is text only. */
  optionImages?: (string | null)[];
}

export interface QuizPack {
  id: string;
  name: string;
  description: string;
  /** A cover picture for the pack list and the TV lobby (an image ID). */
  cover?: string;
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
  /** The cover picture's image ID, if the pack has one. */
  cover: string | null;
}

/** Whether `choice` is one of the question's right answers. */
export function isRightAnswer(q: Pick<QuizQuestion, "answers">, choice: number): boolean {
  return q.answers.includes(choice);
}

/** The option's picture, if it has one. */
export function optionImage(q: Pick<QuizQuestion, "optionImages">, index: number): string | null {
  return q.optionImages?.[index] ?? null;
}
