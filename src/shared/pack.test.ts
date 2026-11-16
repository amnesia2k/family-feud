import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isPlayable, matchAnswer, parsePack, rankAnswers, snapshotPack, tiedRanks, validatePack } from "./pack.ts";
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

  it("requires 4 main, 2+ Sudden Death, and 5 Fast Money questions", () => {
    const p = clone();
    p.main.pop();
    p.suddenDeath = p.suddenDeath.slice(0, 1);
    p.fastMoney.pop();
    const e = errors(p);
    assert.ok(e.some((m) => m.includes("exactly 4")));
    assert.ok(e.some((m) => m.includes("at least 2")));
    assert.ok(e.some((m) => m.includes("exactly 5")));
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
    assert.ok(errors(p).some((m) => m.includes("at least one answer")));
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
