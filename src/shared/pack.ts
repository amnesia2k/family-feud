import { z } from "zod";
import { RULES } from "./rules.ts";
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

/** A copy of the pack with every question's answers stored in rank order. */
export function snapshotPack(pack: Pack): Pack {
  const rankQ = (q: Question): Question => ({ ...q, answers: rankAnswers(q).map((a) => ({ ...a, aliases: [...a.aliases] })) });
  return {
    ...pack,
    main: pack.main.map(rankQ),
    suddenDeath: pack.suddenDeath.map(rankQ),
    fastMoney: pack.fastMoney.map(rankQ),
  };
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

export const SECTION_REQUIREMENTS: Record<Section, { min: number; max: number }> = {
  main: { min: RULES.multipliers.length, max: RULES.multipliers.length },
  suddenDeath: { min: 2, max: 10 },
  fastMoney: { min: RULES.fastMoneyQuestions, max: RULES.fastMoneyQuestions },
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
    if (list.length < req.min || list.length > req.max) {
      issues.push({
        level: "error",
        section,
        message:
          req.min === req.max
            ? `${label} needs exactly ${req.min} questions (has ${list.length}).`
            : `${label} needs at least ${req.min} questions (has ${list.length}).`,
      });
    }

    list.forEach((q, index) => {
      const where = { section, index };
      const name = `${label} ${index + 1}`;
      const push = (level: PackIssue["level"], message: string) => issues.push({ level, ...where, message: `${name}: ${message}` });

      if (seenQuestionIds.has(q.id)) push("error", `duplicate question ID "${q.id}".`);
      seenQuestionIds.add(q.id);
      if (!q.prompt.trim()) push("error", "the question text is empty.");

      if (q.answers.length === 0) {
        push("error", "add at least one answer.");
        return;
      }
      if (section === "main" && q.answers.length > RULES.maxBoardAnswers) {
        push("error", `a board holds at most ${RULES.maxBoardAnswers} answers.`);
      }
      if (section === "main" && q.answers.length < 3) push("warning", "boards usually show at least 3 answers.");

      const answerIds = new Set<string>();
      const terms = new Map<string, string>(); // normalized term -> answer id
      let total = 0;
      for (const a of q.answers) {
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
            const other = q.answers.find((x) => x.id === owner)?.label ?? owner;
            push("error", `"${a.label}" and "${other}" share the term "${n}". Labels and aliases must be distinct.`);
          }
        }
      }
      if (total > RULES.surveySize) push("error", `counts total ${total}, more than the ${RULES.surveySize} people surveyed.`);

      const ranked = rankAnswers(q);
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

export function blankQuestion(): Question {
  return { id: newId("q"), prompt: "", answers: [] };
}

export function blankPack(name = "Untitled pack"): Pack {
  return {
    id: newId("p"),
    name,
    description: "",
    practice: false,
    main: Array.from({ length: SECTION_REQUIREMENTS.main.min }, blankQuestion),
    suddenDeath: Array.from({ length: SECTION_REQUIREMENTS.suddenDeath.min }, blankQuestion),
    fastMoney: Array.from({ length: SECTION_REQUIREMENTS.fastMoney.min }, blankQuestion),
  };
}
