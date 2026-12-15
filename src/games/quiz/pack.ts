import { z } from "zod";
import type { PackFormat } from "../../platform/game-plugin.ts";
import { imageIdSchema } from "../../platform/images.ts";
import {
  CATEGORY_MAX,
  DESCRIPTION_MAX,
  MAX_OPTIONS,
  MAX_QUESTIONS,
  MAX_SECONDS,
  MIN_OPTIONS,
  MIN_SECONDS,
  NAME_MAX,
  OPTION_MAX,
  POINTS_MODES,
  PROMPT_MAX,
  TRUE_FALSE_OPTIONS,
  type QuizPack,
  type QuizPackDetail,
  type QuizPackIssue,
  type QuizQuestion,
} from "./types.ts";

// ---------- Shape (rules about content live in validateQuizPack) ----------

const idSchema = z.string().trim().min(1).max(64);

// Drafts may be half written, so the shape allows empty text, too few options
// and no right answer yet; validateQuizPack reports those, and only a clean
// pack can be played.
const questionShape = z.object({
  id: idSchema,
  kind: z.enum(["quiz", "truefalse"]).optional(),
  prompt: z.string().trim().max(PROMPT_MAX),
  options: z.array(z.string().trim().max(OPTION_MAX)).max(MAX_OPTIONS),
  answers: z.array(z.number().int().min(0).max(MAX_OPTIONS - 1)).max(MAX_OPTIONS),
  seconds: z.number().int().min(MIN_SECONDS).max(MAX_SECONDS).optional(),
  points: z.enum(POINTS_MODES).optional(),
  category: z.string().trim().max(CATEGORY_MAX).optional(),
  image: imageIdSchema.optional(),
  optionImages: z.array(imageIdSchema.nullable()).max(MAX_OPTIONS).optional(),
});

// Packs saved before a question could have several right answers stored one
// `answer` index; they still load, as a one-item `answers`.
export const quizQuestionSchema = z.preprocess((raw) => {
  if (!isRecord(raw) || "answers" in raw || !("answer" in raw)) return raw;
  const { answer, ...rest } = raw;
  return { ...rest, answers: [answer] };
}, questionShape);

export const quizPackSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(NAME_MAX),
  description: z.string().max(DESCRIPTION_MAX).default(""),
  cover: imageIdSchema.optional(),
  questions: z.array(quizQuestionSchema).max(MAX_QUESTIONS),
});

/** Parses unknown JSON into a pack. Returns the first few problems instead of throwing. */
export function parseQuizPack(input: unknown): { pack: QuizPack } | { error: string } {
  const result = quizPackSchema.safeParse(input);
  if (!result.success) {
    const first = result.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join(".") || "pack"}: ${i.message}`)
      .join("; ");
    return { error: first };
  }
  return { pack: result.data };
}

// ---------- Content rules ----------

/** Everything the editor should point out, in question order. */
export function validateQuizPack(pack: QuizPack): QuizPackIssue[] {
  const issues: QuizPackIssue[] = [];
  if (pack.questions.length === 0) issues.push({ level: "error", questionId: null, message: "Add at least one question." });
  pack.questions.forEach((q, i) => {
    const at = (level: QuizPackIssue["level"], message: string) => issues.push({ level, questionId: q.id, message: `Question ${i + 1}: ${message}` });
    if (!q.prompt) at("error", "write the question.");
    if (q.kind === "truefalse") return checkTrueFalse(q, at);
    if (q.options.length < MIN_OPTIONS) at("error", `give at least ${MIN_OPTIONS} options.`);
    if (q.options.some((o, j) => !o && !q.optionImages?.[j])) at("error", "give every option text or a picture, or remove the empty one.");
    if (q.answers.length === 0 || q.answers.some((a) => a >= q.options.length)) at("error", "mark which option is right.");
    else if (q.options.length > 1 && q.answers.length >= q.options.length) at("warning", "every option is marked right, so everyone scores.");
    const texts = q.options.map((o) => o.toLowerCase()).filter(Boolean);
    if (new Set(texts).size < texts.length) at("warning", "two options say the same thing.");
  });
  return issues;
}

function checkTrueFalse(q: QuizQuestion, at: (level: QuizPackIssue["level"], message: string) => void) {
  const fixed = q.options.length === TRUE_FALSE_OPTIONS.length && q.options.every((o, j) => o === TRUE_FALSE_OPTIONS[j]);
  if (!fixed) at("error", "a true or false question has just the options True and False.");
  if (q.answers.length !== 1 || q.answers[0] >= TRUE_FALSE_OPTIONS.length) at("error", "mark whether it is true or false.");
}

/** A pack can start a game once it has a question and nothing blocks play. */
export function isQuizPackPlayable(pack: QuizPack): boolean {
  return validateQuizPack(pack).every((i) => i.level !== "error");
}

/** A new question: four empty options, the first marked right until the host picks. */
export function blankQuestion(): QuizQuestion {
  return { id: newQuizId("q"), prompt: "", options: ["", "", "", ""], answers: [0] };
}

export function blankQuizPack(): QuizPack {
  return { id: "new", name: "New quiz", description: "", questions: [blankQuestion()] };
}

/**
 * Fills the gaps hand-written or AI-written JSON usually has: missing or
 * repeated question IDs, a missing name, and an answer given as the option's
 * text ("Abuja") or a letter ("B") instead of its index. Anything else passes
 * through so parseQuizPack and validateQuizPack still report real problems.
 */
export function fillQuizImportDefaults(input: unknown): unknown {
  if (!isRecord(input)) return input;
  const seen = new Set<string>();
  const questions = Array.isArray(input.questions)
    ? input.questions.map((q: unknown) => {
        if (!isRecord(q)) return q;
        const { answer, ...rest } = q;
        // AI replies use either `answer` (one) or `answers` (several); both become `answers`.
        const given = Array.isArray(q.answers) ? q.answers : answer === undefined ? [] : [answer];
        const answers = given.map((a: unknown) => answerIndex(a, q.options));
        const trueFalse = q.kind === "truefalse" || looksTrueFalse(q.options);
        return trueFalse
          ? { ...rest, id: freshId(q.id, seen), kind: "truefalse", options: [...TRUE_FALSE_OPTIONS], answers }
          : { ...rest, id: freshId(q.id, seen), answers };
      })
    : (input.questions ?? []);
  const name = typeof input.name === "string" && input.name.trim() ? input.name : "Imported quiz";
  return { ...input, name, questions };
}

const LETTERS = ["a", "b", "c", "d"];

/** Options that read "True" and "False" in any case: a true or false question written by hand. */
function looksTrueFalse(options: unknown): boolean {
  return Array.isArray(options) && options.length === 2 && options.every((o, i) => typeof o === "string" && o.trim().toLowerCase() === TRUE_FALSE_OPTIONS[i].toLowerCase());
}

/** An index stays an index; "B" or the right option's text becomes its index. */
function answerIndex(answer: unknown, options: unknown): unknown {
  if (typeof answer !== "string") return answer;
  const text = answer.trim().toLowerCase();
  if (Array.isArray(options)) {
    const byText = options.findIndex((o) => typeof o === "string" && o.trim().toLowerCase() === text);
    if (byText >= 0) return byText;
  }
  const byLetter = LETTERS.indexOf(text);
  if (byLetter >= 0) return byLetter;
  return /^\d+$/.test(text) ? Number(text) : answer;
}

export function quizPackDetail(pack: QuizPack): QuizPackDetail {
  const categories = [...new Set(pack.questions.map((q) => q.category).filter((c): c is string => !!c))];
  return { questions: pack.questions.length, categories, cover: pack.cover ?? null };
}

/**
 * The PackFormat any quiz game plugs in, with that game's built-in packs.
 * Quiz Race and Live Trivia read the same packs, so the format lives here.
 */
export function quizPackFormat(builtIn: Record<string, QuizPack>): PackFormat<QuizPack, QuizPackDetail> {
  return {
    builtIn,
    parse: parseQuizPack,
    isPlayable: isQuizPackPlayable,
    blank: blankQuizPack,
    validate: validateQuizPack,
    importDefaults: fillQuizImportDefaults,
    name: (pack) => pack.name,
    withId: (pack, id) => ({ ...pack, id }),
    detail: quizPackDetail,
  };
}

// ---------- IDs ----------

export function newQuizId(prefix = ""): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}${Date.now().toString(36).slice(-4)}${rand}`;
}

/** Keeps a usable, unique ID; otherwise issues a new one. */
function freshId(id: unknown, seen: Set<string>): string {
  let next = typeof id === "string" && id.trim() ? id.trim() : "";
  if (!next || seen.has(next)) {
    do next = newQuizId("q");
    while (seen.has(next));
  }
  seen.add(next);
  return next;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
