import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { blankQuizPack, fillQuizImportDefaults, isQuizPackPlayable, parseQuizPack, quizPackDetail, validateQuizPack } from "./pack.ts";
import { MAX_POINTS, MIN_CORRECT_POINTS, speedPoints, STREAK_BONUS_MAX, STREAK_STEP, streakBonus } from "./scoring.ts";
import type { QuizPack } from "./types.ts";

const PACK: QuizPack = {
  id: "p",
  name: "Test",
  description: "",
  questions: [{ id: "q1", prompt: "Capital of Nigeria?", options: ["Lagos", "Abuja"], answer: 1, category: "Geography" }],
};

describe("quiz scoring", () => {
  it("pays the most for an instant answer and never less than the floor for a right one", () => {
    assert.equal(speedPoints(0, 20_000), MAX_POINTS);
    assert.equal(speedPoints(20_000, 20_000), MIN_CORRECT_POINTS);
    assert.equal(speedPoints(10_000, 20_000), (MAX_POINTS + MIN_CORRECT_POINTS) / 2);
    // Clock skew can't push points outside the range.
    assert.equal(speedPoints(-500, 20_000), MAX_POINTS);
    assert.equal(speedPoints(25_000, 20_000), MIN_CORRECT_POINTS);
  });

  it("adds a streak bonus from the second right answer, capped", () => {
    assert.equal(streakBonus(1), 0);
    assert.equal(streakBonus(2), STREAK_STEP);
    assert.equal(streakBonus(4), 3 * STREAK_STEP);
    assert.equal(streakBonus(50), STREAK_BONUS_MAX);
  });
});

describe("quiz packs", () => {
  it("accepts a clean pack and lists its categories", () => {
    const parsed = parseQuizPack(PACK);
    assert.ok("pack" in parsed);
    assert.equal(isQuizPackPlayable(PACK), true);
    assert.deepEqual(quizPackDetail(PACK), { questions: 1, categories: ["Geography"] });
  });

  it("parses a half-written draft but won't play it", () => {
    const draft = blankQuizPack();
    assert.ok("pack" in parseQuizPack(draft));
    assert.equal(isQuizPackPlayable(draft), false);
    const messages = validateQuizPack(draft).map((i) => i.message);
    assert.ok(messages.some((m) => m.includes("write the question")));
    assert.ok(messages.some((m) => m.includes("fill in every option")));
  });

  it("refuses a right answer that points past the options, and an empty pack", () => {
    const wrong = { ...PACK, questions: [{ ...PACK.questions[0], answer: 3 }] };
    assert.ok(validateQuizPack(wrong).some((i) => i.level === "error" && i.message.includes("which option is right")));
    assert.equal(isQuizPackPlayable({ ...PACK, questions: [] }), false);
  });

  it("warns about repeated options without blocking play", () => {
    const twins = { ...PACK, questions: [{ ...PACK.questions[0], options: ["Abuja", "abuja"] }] };
    const issues = validateQuizPack(twins);
    assert.ok(issues.some((i) => i.level === "warning"));
    assert.equal(isQuizPackPlayable(twins), true);
  });

  it("fixes the usual gaps in imported JSON: ids, a name, answers given as text or a letter", () => {
    const raw = {
      questions: [
        { prompt: "A?", options: ["x", "y"], answer: "y" },
        { id: "dup", prompt: "B?", options: ["x", "y", "z"], answer: "C" },
        { id: "dup", prompt: "C?", options: ["x", "y"], answer: 0 },
      ],
    };
    const fixed = fillQuizImportDefaults(raw) as QuizPack;
    assert.equal(fixed.name, "Imported quiz");
    assert.deepEqual(
      fixed.questions.map((q) => q.answer),
      [1, 2, 0],
    );
    const ids = fixed.questions.map((q) => q.id);
    assert.equal(new Set(ids).size, 3);
    assert.ok("pack" in parseQuizPack({ ...fixed, id: "import" }));
  });
});

describe("quiz AI prompt", () => {
  it("its example imports as a playable pack, so a reply that copies the shape works", async () => {
    const { AI_QUIZ_EXAMPLE } = await import("./ai-prompt.ts");
    const fixed = fillQuizImportDefaults(structuredClone(AI_QUIZ_EXAMPLE));
    const parsed = parseQuizPack({ ...(fixed as object), id: "import" });
    assert.ok("pack" in parsed);
    assert.equal(isQuizPackPlayable(parsed.pack), true);
  });

  it("asks for the chosen number of questions and the host's topics", async () => {
    const { buildQuizAiPrompt, QUIZ_TOPICS_PLACEHOLDER } = await import("./ai-prompt.ts");
    const prompt = buildQuizAiPrompt({ topics: "Afrobeats, Lagos", count: 15, level: "easy" });
    assert.match(prompt, /exactly 15 questions/);
    assert.match(prompt, /TOPICS: Afrobeats, Lagos/);
    assert.match(buildQuizAiPrompt(), new RegExp(QUIZ_TOPICS_PLACEHOLDER.replace(/[[\]]/g, "\\$&")));
  });
});
