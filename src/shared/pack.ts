import { z } from "zod";
import { DEFAULT_RULES, ROUND_LIMITS, RULES } from "./rules.ts";
import type { Answer, Pack, Question } from "./types.ts";

// ---------- Runtime schema (shape only; game rules live in validatePack) ----------

const idSchema = z.string().trim().min(1).max(64);

export const answerSchema = z.object({
  id: idSchema,
  label: z.string().trim().max(80),
  points: z.number().int().min(0).max(RULES.surveySize),
  aliases: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
});

export const questionSchema = z.object({
  id: idSchema,
  prompt: z.string().trim().max(300),
  answers: z.array(answerSchema).max(20),
  designatedTopId: z.string().optional(),
});

export const packSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(80),
  description: z.string().max(500).default(""),
  practice: z.boolean().default(false),
  main: z.array(questionSchema).max(10),
  suddenDeath: z.array(questionSchema).max(10),
  fastMoney: z.array(questionSchema).max(10),
});

/** Parses unknown JSON into a Pack shape. Returns issues instead of throwing. */
export function parsePack(input: unknown): { pack: Pack } | { error: string } {
  const result = packSchema.safeParse(input);
  if (!result.success) {
    const first = result.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join(".") || "pack"}: ${i.message}`)
      .join("; ");
    return { error: first };
  }
  return { pack: result.data as Pack };
}

/**
 * Fills the gaps hand-written or AI-written pack JSON usually has before it is
 * parsed: missing or repeated question/answer IDs, missing aliases, a missing
 * name, and counts written as strings ("38"). Anything else passes through
 * untouched so parsePack and validatePack still report real problems.
 */
export function fillImportDefaults(input: unknown): unknown {
  if (!isRecord(input)) return input;
  const seenQuestions = new Set<string>();
  const fixQuestion = (q: unknown): unknown => {
    if (!isRecord(q)) return q;
    const seenAnswers = new Set<string>();
    const answers = Array.isArray(q.answers)
      ? q.answers.map((a: unknown) => {
          if (!isRecord(a)) return a;
          const id = freshId(a.id, seenAnswers, "a");
          const points = typeof a.points === "string" && /^\s*\d+\s*$/.test(a.points) ? Number(a.points) : a.points;
          return { ...a, id, points, aliases: a.aliases ?? [] };
        })
      : q.answers;
    return { ...q, id: freshId(q.id, seenQuestions, "q"), answers };
  };
  const out: Record<string, unknown> = { ...input };
  if (typeof out.name !== "string" || !out.name.trim()) out.name = "Imported pack";
  for (const section of ["main", "suddenDeath", "fastMoney"] as const) {
    out[section] = Array.isArray(input[section]) ? input[section].map(fixQuestion) : (input[section] ?? []);
  }
  return out;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Keeps a usable, unique ID; otherwise issues a new one. */
function freshId(id: unknown, seen: Set<string>, prefix: string): string {
  let next = typeof id === "string" && id.trim() ? id.trim() : "";
  if (!next || seen.has(next)) {
    do next = newId(prefix);
    while (seen.has(next));
  }
  seen.add(next);
  return next;
}

// ---------- Ranking ----------

/**
 * Ranks answers highest count first. Equal counts keep the moderator's order,
 * except a designated No. 1 is moved to the top of a tied top group.
 */
export function rankAnswers(q: Pick<Question, "answers" | "designatedTopId">): Answer[] {
  const ranked = q.answers
    .map((a, i) => ({ a, i }))
    .sort((x, y) => y.a.points - x.a.points || x.i - y.i)
    .map((x) => x.a);
  if (q.designatedTopId && ranked.length > 1) {
    const top = ranked[0].points;
    const idx = ranked.findIndex((a) => a.id === q.designatedTopId);
    if (idx > 0 && ranked[idx].points === top) {
      const [d] = ranked.splice(idx, 1);
      ranked.unshift(d);
    }
  }
  return ranked;
}

/** Indices (in ranked order) whose count ties with a neighbour. */
export function tiedRanks(ranked: Answer[]): Set<number> {
  const tied = new Set<number>();
  for (let i = 1; i < ranked.length; i++) {
    if (ranked[i].points === ranked[i - 1].points) {
      tied.add(i);
      tied.add(i - 1);
    }
  }
  return tied;
}

/**
 * A copy of the pack with every question's answers stored in rank order.
 * Empty answer rows are left out. Untouched blank questions in the optional sections are dropped, so a game
 * only ever sees questions that can be played.
 */
export function snapshotPack(pack: Pack): Pack {
  // Empty answer rows are dropped, so a question with fewer answers plays a smaller board.
  const rankQ = (q: Question): Question => ({
    ...q,
    answers: rankAnswers({ ...q, answers: filledAnswers(q) }).map((a) => ({ ...a, aliases: [...a.aliases] })),
  });
  return {
    ...pack,
    main: pack.main.map(rankQ),
    suddenDeath: usedQuestions(pack.suddenDeath).map(rankQ),
    fastMoney: usedQuestions(pack.fastMoney).map(rankQ),
  };
}

/** True for an answer row nobody has filled in: no text, no count, no aliases. */
export function isBlankAnswer(a: Answer): boolean {
  return !a.label.trim() && a.points === 0 && a.aliases.length === 0;
}

/** The answers that count. Empty rows (e.g. unused slots on a new question) are ignored. */
export function filledAnswers(q: Pick<Question, "answers">): Answer[] {
  return q.answers.filter((a) => !isBlankAnswer(a));
}

/** True for a question nobody has started writing: no text and only empty answer rows. */
export function isBlankQuestion(q: Question): boolean {
  return !q.prompt.trim() && q.answers.every(isBlankAnswer);
}

/** Questions in a section that count. Blank ones are ignored in optional sections. */
export function usedQuestions(list: Question[]): Question[] {
  return list.filter((q) => !isBlankQuestion(q));
}

// ---------- Validation ----------

export type Section = "main" | "suddenDeath" | "fastMoney";

export interface PackIssue {
  level: "error" | "warning";
  section?: Section;
  index?: number;
  message: string;
}

export const SECTION_LABEL: Record<Section, string> = {
  main: "Main round",
  suddenDeath: "Sudden Death",
  fastMoney: "Fast Money",
};

/**
 * Question counts per section. Optional sections may be left empty (or hold
 * only untouched blank questions); once used, they must meet min and max.
 * Sudden Death still happens without prepared questions: the moderator writes
 * one live. Without Fast Money questions, the game ends at the winner.
 */
export const SECTION_REQUIREMENTS: Record<Section, { min: number; max: number; optional: boolean }> = {
  // Enough for any round count; a game needs one main question per round it plays.
  main: { min: 1, max: ROUND_LIMITS.max, optional: false },
  suddenDeath: { min: 1, max: 10, optional: true },
  fastMoney: { min: RULES.fastMoneyQuestions, max: RULES.fastMoneyQuestions, optional: true },
};

export function normalizeAnswer(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\b(a|an|the)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?<=\w{3})(es|s)$/, "");
}

export function validatePack(pack: Pack): PackIssue[] {
  const issues: PackIssue[] = [];
  const seenQuestionIds = new Set<string>();
  const sections: Section[] = ["main", "suddenDeath", "fastMoney"];

  for (const section of sections) {
    const list = pack[section];
    const req = SECTION_REQUIREMENTS[section];
    const label = SECTION_LABEL[section];
    const count = req.optional ? usedQuestions(list).length : list.length;
    const skipped = req.optional && count === 0;
    if (!skipped && (count < req.min || count > req.max)) {
      const [word, n] = req.min === req.max ? ["exactly", req.min] : count < req.min ? ["at least", req.min] : ["at most", req.max];
      issues.push({
        level: "error",
        section,
        message: `${label} needs ${word} ${n} question${n === 1 ? "" : "s"}${req.optional ? ", or none to skip it" : ""} (has ${count}).`,
      });
    }

    list.forEach((q, index) => {
      if (req.optional && isBlankQuestion(q)) return;
      const where = { section, index };
      const name = `${label} ${index + 1}`;
      const push = (level: PackIssue["level"], message: string) => issues.push({ level, ...where, message: `${name}: ${message}` });

      if (seenQuestionIds.has(q.id)) push("error", `duplicate question ID "${q.id}".`);
      seenQuestionIds.add(q.id);
      if (!q.prompt.trim()) push("error", "the question text is empty.");

      const answers = filledAnswers(q);
      if (answers.length === 0) {
        push("error", `add at least ${RULES.minAnswers} answers.`);
        return;
      }
      if (answers.length < RULES.minAnswers) push("error", `needs at least ${RULES.minAnswers} answers (has ${answers.length}).`);
      if (answers.length > RULES.maxAnswers) push("error", `can have at most ${RULES.maxAnswers} answers (has ${answers.length}).`);

      const answerIds = new Set<string>();
      const terms = new Map<string, string>(); // normalized term -> answer id
      let total = 0;
      for (const a of answers) {
        if (answerIds.has(a.id)) push("error", `duplicate answer ID "${a.id}".`);
        answerIds.add(a.id);
        if (!a.label.trim()) push("error", "an answer has no text.");
        if (!Number.isInteger(a.points) || a.points < 0) push("error", `"${a.label}" needs a whole, non-negative count.`);
        if (a.points === 0) push("warning", `"${a.label}" has a count of 0 and can never score.`);
        total += a.points;

        const own = new Set([a.label, ...a.aliases].map(normalizeAnswer).filter(Boolean));
        for (const n of own) {
          const owner = terms.get(n);
          if (owner === undefined) terms.set(n, a.id);
          else {
            const other = answers.find((x) => x.id === owner)?.label ?? owner;
            push("error", `"${a.label}" and "${other}" share the term "${n}". Labels and aliases must be distinct.`);
          }
        }
      }
      if (total > RULES.surveySize) push("error", `counts total ${total}, more than the ${RULES.surveySize} people surveyed.`);

      const ranked = rankAnswers({ ...q, answers });
      if (ranked[0].points <= 0) push("error", "the No. 1 answer needs a count above 0.");
      if (section === "suddenDeath" && ranked.length > 1 && ranked[0].points === ranked[1].points) {
        const designated = q.designatedTopId && ranked[0].id === q.designatedTopId;
        if (!designated) push("error", "the top count is tied. Designate which answer is No. 1.");
      }
    });
  }
  return issues;
}

export function isPlayable(pack: Pack): boolean {
  return validatePack(pack).every((i) => i.level !== "error");
}

/** Finds the answer a spoken response matches by label or alias. */
export function matchAnswer(q: Question, text: string): Answer | null {
  const n = normalizeAnswer(text);
  if (!n) return null;
  for (const a of q.answers) {
    if (normalizeAnswer(a.label) === n) return a;
    if (a.aliases.some((al) => normalizeAnswer(al) === n)) return a;
  }
  return null;
}

export function newId(prefix = ""): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}${Date.now().toString(36).slice(-4)}${rand}`;
}

/** A new question with a full set of empty answer rows. Rows left empty are ignored. */
export function blankQuestion(): Question {
  return {
    id: newId("q"),
    prompt: "",
    answers: Array.from({ length: RULES.maxAnswers }, () => ({ id: newId("a"), label: "", points: 0, aliases: [] })),
  };
}

export function blankPack(name = "Untitled pack"): Pack {
  return {
    id: newId("p"),
    name,
    description: "",
    practice: false,
    main: Array.from({ length: DEFAULT_RULES.multipliers.length }, blankQuestion),
    // Optional sections start empty; the editor adds questions on request.
    suddenDeath: [],
    fastMoney: [],
  };
}
