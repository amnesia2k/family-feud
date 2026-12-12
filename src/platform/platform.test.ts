import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { deadlineIn, hasExpired, secondsLeft } from "./deadline.ts";
import { leaders, rankScores } from "./leaderboard.ts";

describe("deadline", () => {
  it("runs out exactly at the deadline, never when cleared", () => {
    const d = deadlineIn(1_000, 5);
    assert.equal(d, 6_000);
    assert.equal(hasExpired(d, 5_999), false);
    assert.equal(hasExpired(d, 6_000), true);
    assert.equal(hasExpired(null, Number.MAX_SAFE_INTEGER), false);
  });

  it("counts whole seconds up, and stops at zero", () => {
    assert.equal(secondsLeft(6_000, 1_001), 5);
    assert.equal(secondsLeft(6_000, 5_999), 1);
    assert.equal(secondsLeft(6_000, 7_000), 0);
    assert.equal(secondsLeft(null, 0), 0);
  });
});

describe("leaderboard", () => {
  it("ranks high to low, ties share a rank and the next one skips", () => {
    const r = rankScores([
      { id: "a", score: 10 },
      { id: "b", score: 30 },
      { id: "c", score: 30 },
      { id: "d", score: 5 },
    ]);
    assert.deepEqual(
      r.map((e) => [e.id, e.rank]),
      [
        ["b", 1],
        ["c", 1],
        ["a", 3],
        ["d", 4],
      ],
    );
  });

  it("names every leader on a tie, and none when nobody played", () => {
    assert.deepEqual(leaders([{ id: "a", score: 2 }, { id: "b", score: 2 }]), ["a", "b"]);
    assert.deepEqual(leaders([]), []);
  });
});
