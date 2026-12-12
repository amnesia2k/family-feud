import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AI_PACK_EXAMPLE, AI_PACK_SIZES, buildAiPackPrompt, extractJsonObject } from "./ai-prompt.ts";
import { blankPack, blankQuestion, fillImportDefaults, isPlayable, matchAnswer, parsePack, rankAnswers, snapshotPack, tiedRanks, validatePack } from "./pack.ts";
import { STARTER_PACK } from "./starter-pack.ts";
import type { Pack } from "./types.ts";

const clone = (): Pack => structuredClone(STARTER_PACK);
const errors = (p: Pack) => validatePack(p).filter((i) => i.level === "error").map((i) => i.message);

describe("pack validation", () => {
  it("accepts the starter pack", () => {
    assert.deepEqual(errors(STARTER_PACK), []);
    assert.ok(isPlayable(STARTER_PACK));
    assert.ok("pack" in parsePack(JSON.parse(JSON.stringify(STARTER_PACK))));
  });

  it("needs at least one main question (games check the round count), and exactly 5 Fast Money questions once used", () => {
    const p = clone();
    p.main.pop();
    p.fastMoney.pop();
    assert.ok(!errors(p).some((m) => m.startsWith("Main round needs")), "fewer main questions is a rules question, not a pack error");
    p.main = [];
    const e = errors(p);
    assert.ok(e.some((m) => m.includes("Main round needs at least 1")));
    assert.ok(e.some((m) => m.includes("exactly 5 questions, or none")));
  });

  it("Sudden Death and Fast Money are optional", () => {
    const p = clone();
    p.suddenDeath = [];
    p.fastMoney = [];
    assert.deepEqual(errors(p), []);
    assert.ok(isPlayable(p));
  });

  it("untouched blank questions in optional sections are ignored and left out of games", () => {
    const p = clone();
    p.suddenDeath = [blankQuestion(), blankQuestion()];
    p.fastMoney = Array.from({ length: 5 }, blankQuestion);
    assert.deepEqual(errors(p), []);
    const snap = snapshotPack(p);
    assert.equal(snap.suddenDeath.length, 0);
    assert.equal(snap.fastMoney.length, 0);
    // A started question still counts and is checked.
    p.fastMoney[0].prompt = "Name a fruit.";
    assert.ok(errors(p).some((m) => m.includes("exactly 5 questions, or none")));
    assert.ok(errors(p).some((m) => m.includes("add at least 3 answers")));
  });

  it("every question has 3 to 8 answers, in every section", () => {
    for (const section of ["main", "suddenDeath", "fastMoney"] as const) {
      const fewer = clone();
      fewer[section][0].answers.splice(3);
      assert.deepEqual(errors(fewer), [], section);
      const tooFew = clone();
      tooFew[section][0].answers.splice(2);
      assert.ok(errors(tooFew).some((m) => m.includes("needs at least 3 answers (has 2)")), section);
      const q = clone();
      q[section][0].answers.push({ id: "extra", label: "Something new", points: 1, aliases: [] });
      assert.ok(errors(q).some((m) => m.includes("at most 8 answers (has 9)")), section);
    }
    for (const section of ["main", "suddenDeath", "fastMoney"] as const) {
      for (const q of STARTER_PACK[section]) assert.equal(q.answers.length, 8);
    }
  });

  it("a new question comes with 8 empty answer rows", () => {
    const q = blankQuestion();
    assert.equal(q.answers.length, 8);
    assert.ok(q.answers.every((a) => a.label === "" && a.points === 0));
  });

  it("empty answer rows are ignored, and left off the board in a game", () => {
    const p = clone();
    const q = p.main[0];
    q.answers.splice(5);
    q.answers.push(...blankQuestion().answers.slice(0, 3));
    assert.equal(q.answers.length, 8);
    assert.deepEqual(errors(p), []);
    assert.equal(snapshotPack(p).main[0].answers.length, 5);
    assert.ok(snapshotPack(p).main[0].answers.every((a) => a.label));
  });

  it("a new blank pack starts with empty optional sections", () => {
    const p = blankPack();
    assert.equal(p.main.length, 4);
    assert.equal(p.suddenDeath.length, 0);
    assert.equal(p.fastMoney.length, 0);
  });

  it("rejects duplicate IDs and labels, alias conflicts, and totals over 100", () => {
    const p = clone();
    p.main[1].id = p.main[0].id;
    p.main[0].answers[1].label = p.main[0].answers[0].label;
    p.main[2].answers[1].aliases.push(p.main[2].answers[0].label);
    p.main[3].answers[0].points = 90;
    const e = errors(p).join("\n");
    assert.match(e, /duplicate question ID/);
    assert.match(e, /share the term/);
    assert.match(e, /more than the 100/);
  });

  it("rejects a missing top answer and invalid JSON scores", () => {
    const p = clone();
    p.fastMoney[0].answers = [];
    assert.ok(errors(p).some((m) => m.includes("add at least 3 answers")));
    const bad = JSON.parse(JSON.stringify(STARTER_PACK));
    bad.main[0].answers[0].points = -3;
    assert.ok("error" in parsePack(bad));
    bad.main[0].answers[0].points = 2.5;
    assert.ok("error" in parsePack(bad));
  });

  it("requires a designated No. 1 for tied Sudden Death questions", () => {
    const p = clone();
    p.suddenDeath[0].answers[0].points = 40;
    p.suddenDeath[0].answers[1].points = 40;
    assert.ok(errors(p).some((m) => m.includes("Designate")));
    p.suddenDeath[0].designatedTopId = p.suddenDeath[0].answers[1].id;
    assert.deepEqual(errors(p), []);
    assert.equal(rankAnswers(p.suddenDeath[0])[0].id, p.suddenDeath[0].answers[1].id);
  });
});

describe("ranking", () => {
  it("ranks by count and keeps moderator order for ties", () => {
    const q = {
      answers: [
        { id: "a", label: "Bread", points: 24, aliases: [] },
        { id: "b", label: "Rice", points: 38, aliases: [] },
        { id: "c", label: "Pasta", points: 24, aliases: [] },
      ],
    };
    const ranked = rankAnswers(q);
    assert.deepEqual(ranked.map((a) => a.id), ["b", "a", "c"]);
    assert.deepEqual([...tiedRanks(ranked)].sort(), [1, 2]);
  });

  it("snapshots answers in rank order without sharing references", () => {
    const p = clone();
    p.main[0].answers.reverse();
    const snap = snapshotPack(p);
    assert.equal(snap.main[0].answers[0].label, "Check phone");
    p.main[0].answers[0].label = "edited";
    assert.notEqual(snap.main[0].answers.at(-1)!.label, "edited");
  });

  it("matches spoken answers by label or alias", () => {
    const q = STARTER_PACK.main[2];
    assert.equal(matchAnswer(q, "the TV remote")?.label, "Remote control");
    assert.equal(matchAnswer(q, "Coins!")?.label, "Coins");
    assert.equal(matchAnswer(q, "dog"), null);
  });
});

describe("AI-written pack import", () => {
  // A reply shaped like the prompt's example, scaled up to full section sizes.
  const aiReply = () => {
    const grow = <T extends { prompt: string }>(list: T[], n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...structuredClone(list[0]), prompt: `${list[0].prompt} (${i + 1})` }));
    return {
      ...structuredClone(AI_PACK_EXAMPLE),
      main: grow(AI_PACK_EXAMPLE.main, AI_PACK_SIZES.main),
      suddenDeath: grow(AI_PACK_EXAMPLE.suddenDeath, AI_PACK_SIZES.suddenDeath),
      fastMoney: grow(AI_PACK_EXAMPLE.fastMoney, AI_PACK_SIZES.fastMoney),
    };
  };

  it("a reply following the prompt's example imports as a playable pack", () => {
    const parsed = parsePack({ ...(fillImportDefaults(aiReply()) as object), id: "import" });
    assert.ok("pack" in parsed, "error" in parsed ? parsed.error : "");
    assert.deepEqual(errors(parsed.pack), []);
  });

  it("replaces missing and repeated IDs and coerces string counts", () => {
    const reply = aiReply();
    const raw = reply.main.map((q) => ({ ...q, id: "q1", answers: q.answers.map((a) => ({ ...a, points: String(a.points), id: "x" })) }));
    const filled = fillImportDefaults({ ...reply, main: raw }) as Pack;
    assert.equal(new Set(filled.main.map((q) => q.id)).size, filled.main.length);
    assert.equal(new Set(filled.main[0].answers.map((a) => a.id)).size, filled.main[0].answers.length);
    assert.equal(typeof filled.main[0].answers[0].points, "number");
  });

  it("finds the JSON inside a chatty, fenced reply", () => {
    const text = 'Sure! Here is your pack:\n```json\n{"name": "X", "main": []}\n```\nHave fun!';
    assert.deepEqual(JSON.parse(extractJsonObject(text)), { name: "X", main: [] });
  });

  it("the prompt names the topics and states the section sizes", () => {
    const p = buildAiPackPrompt({ topics: "Nollywood, jollof rice" });
    assert.match(p, /TOPICS: Nollywood, jollof rice/);
    assert.match(p, new RegExp(`exactly ${AI_PACK_SIZES.main} questions`));
    assert.match(p, new RegExp(`exactly ${AI_PACK_SIZES.fastMoney} questions`));
    assert.match(buildAiPackPrompt(), /\[WRITE YOUR TOPICS HERE\]/);
  });

  it("the prompt asks for 10 main questions whose answers total exactly 100, and its example does", () => {
    const p = buildAiPackPrompt({ topics: "x" });
    assert.equal(AI_PACK_SIZES.main, 10);
    assert.match(p, /"main" \(required\) has exactly 10 questions/);
    assert.match(p, /add up to exactly 100/);
    assert.match(p, /RESPONSE FORMAT: Always reply in JSON/);
    assert.match(p, /Your response is always JSON/);
    const example = JSON.parse(p.slice(p.indexOf("\n{"))) as typeof AI_PACK_EXAMPLE;
    for (const q of [...example.main, ...example.suddenDeath, ...example.fastMoney]) {
      assert.equal(q.answers.reduce((sum, a) => sum + a.points, 0), 100, q.prompt);
    }
  });

  it("the prompt allows 3 to 8 answers and its example shows 8 per question", () => {
    const p = buildAiPackPrompt({ topics: "x" });
    assert.match(p, /has 3 to 8 answers/);
    const example = JSON.parse(p.slice(p.indexOf("\n{"))) as typeof AI_PACK_EXAMPLE;
    for (const q of [...example.main, ...example.suddenDeath, ...example.fastMoney]) assert.equal(q.answers.length, 8);
  });

  it("a prompt without the optional rounds asks for empty lists, and that reply is playable", () => {
    const p = buildAiPackPrompt({ topics: "x", suddenDeath: false, fastMoney: false });
    assert.match(p, /"suddenDeath" is optional and NOT wanted/);
    assert.match(p, /"fastMoney" is optional and NOT wanted/);
    const reply = { ...aiReply(), suddenDeath: [], fastMoney: [] };
    const parsed = parsePack({ ...(fillImportDefaults(reply) as object), id: "import" });
    assert.ok("pack" in parsed);
    assert.deepEqual(errors(parsed.pack), []);
  });
});
