import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { blankQuizPack, fillQuizImportDefaults, isQuizPackPlayable, parseQuizPack, quizPackDetail, validateQuizPack } from "./pack.ts";
import { MAX_POINTS, MIN_CORRECT_POINTS, speedPoints, STREAK_BONUS_MAX, STREAK_STEP, streakBonus } from "./scoring.ts";
import type { QuizPack } from "./types.ts";

const PACK: QuizPack = {
  id: "p",
  name: "Test",
  description: "",
  questions: [{ id: "q1", prompt: "Capital of Nigeria?", options: ["Lagos", "Abuja"], answers: [1], category: "Geography" }],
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
    assert.deepEqual(quizPackDetail(PACK), { questions: 1, categories: ["Geography"], cover: null });
  });

  it("parses a half-written draft but won't play it", () => {
    const draft = blankQuizPack();
    assert.ok("pack" in parseQuizPack(draft));
    assert.equal(isQuizPackPlayable(draft), false);
    const messages = validateQuizPack(draft).map((i) => i.message);
    assert.ok(messages.some((m) => m.includes("write the question")));
    assert.ok(messages.some((m) => m.includes("give every option text or a picture")));
  });

  it("refuses a right answer that points past the options, and an empty pack", () => {
    const wrong = { ...PACK, questions: [{ ...PACK.questions[0], answers: [3] }] };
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
      fixed.questions.map((q) => q.answers),
      [[1], [2], [0]],
    );
    const ids = fixed.questions.map((q) => q.id);
    assert.equal(new Set(ids).size, 3);
    assert.ok("pack" in parseQuizPack({ ...fixed, id: "import" }));
  });
});

describe("quiz question types", () => {
  it("still loads a pack saved with one `answer` index", () => {
    const parsed = parseQuizPack({ ...PACK, questions: [{ id: "old", prompt: "A?", options: ["x", "y"], answer: 1 }] });
    assert.ok("pack" in parsed);
    assert.deepEqual(parsed.pack.questions[0].answers, [1]);
  });

  it("plays a question with several right answers, and warns when every option is right", () => {
    const multi = { ...PACK, questions: [{ ...PACK.questions[0], options: ["a", "b", "c"], answers: [0, 2] }] };
    assert.equal(isQuizPackPlayable(multi), true);
    const all = { ...PACK, questions: [{ ...PACK.questions[0], answers: [0, 1] }] };
    assert.ok(validateQuizPack(all).some((i) => i.level === "warning" && i.message.includes("every option")));
  });

  it("holds a true or false question to True and False with one answer", () => {
    const tf = { id: "tf", kind: "truefalse" as const, prompt: "Water is wet.", options: ["True", "False"], answers: [0] };
    assert.equal(isQuizPackPlayable({ ...PACK, questions: [tf] }), true);
    assert.equal(isQuizPackPlayable({ ...PACK, questions: [{ ...tf, options: ["Yes", "No"] }] }), false);
    assert.equal(isQuizPackPlayable({ ...PACK, questions: [{ ...tf, answers: [0, 1] }] }), false);
  });

  it("lets a picture stand in for an option's text, and refuses a picture that isn't an uploaded ID", () => {
    const pictured = { ...PACK, questions: [{ ...PACK.questions[0], options: ["", "Abuja"], optionImages: ["partydeck/quiz/abc123", null] }] };
    assert.equal(isQuizPackPlayable(pictured), true);
    assert.ok("error" in parseQuizPack({ ...PACK, cover: "https://evil.example/x.png" }));
  });

  it("turns imported True/False options and several answers into the stored shape", () => {
    const fixed = fillQuizImportDefaults({ questions: [{ prompt: "Sky is blue?", options: ["true", "FALSE"], answer: "True" }, { prompt: "Pick two", options: ["a", "b", "c"], answers: ["a", "C"] }] }) as QuizPack;
    assert.equal(fixed.questions[0].kind, "truefalse");
    assert.deepEqual(fixed.questions[0].options, ["True", "False"]);
    assert.deepEqual(fixed.questions[0].answers, [0]);
    assert.deepEqual(fixed.questions[1].answers, [0, 2]);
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

describe("quiz question edits", () => {
  it("keeps right answers and pictures on the same options when one is removed", async () => {
    const { removeOption } = await import("./editor/question-edits.ts");
    const q = { id: "q", prompt: "?", options: ["a", "b", "c"], answers: [0, 2], optionImages: ["img-a", null, "img-c"] };
    const out = removeOption(q, 1);
    assert.deepEqual(out.options, ["a", "c"]);
    assert.deepEqual(out.answers, [0, 1]);
    assert.deepEqual(out.optionImages, ["img-a", "img-c"]);
  });

  it("switches between multiple choice and true or false without leaving a broken question", async () => {
    const { setKind, toggleAnswer } = await import("./editor/question-edits.ts");
    const tf = setKind({ id: "q", prompt: "?", options: ["a", "b", "c"], answers: [2], optionImages: ["x", null, null] }, "truefalse");
    assert.deepEqual([tf.options, tf.answers, tf.optionImages], [["True", "False"], [0], undefined]);
    assert.deepEqual(toggleAnswer(tf, 1).answers, [1]);
    const back = setKind(tf, "quiz");
    assert.equal(back.kind, undefined);
    assert.equal(back.options.length, 4);
  });
});
