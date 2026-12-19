import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { eventPoints, placePoints, placingsFromScores } from "./event-scoring.ts";

describe("event scoring", () => {
  it("gives 3, 2 and 1 points to the top three places and nothing below", () => {
    assert.deepEqual([1, 2, 3, 4, 9].map(placePoints), [3, 2, 1, 0, 0]);
  });

  it("groups tied scores into one place and skips the next", () => {
    const placings = placingsFromScores([
      { id: "a", score: 10 },
      { id: "b", score: 30 },
      { id: "c", score: 10 },
    ]);
    assert.deepEqual(placings, [
      { place: 1, ids: ["b"] },
      { place: 2, ids: ["a", "c"] },
    ]);
  });

  it("expands a team's place into its members", () => {
    const members: Record<string, string[]> = { "1": ["p1", "p2"], "2": ["p3"] };
    const placings = placingsFromScores(
      [
        { id: "1", score: 5 },
        { id: "2", score: 8 },
      ],
      (team) => members[team] ?? [],
    );
    assert.deepEqual(placings, [
      { place: 1, ids: ["p3"] },
      { place: 2, ids: ["p1", "p2"] },
    ]);
  });

  it("adds points across games, once per guest per game", () => {
    const guestOf: Record<string, string[]> = { p1: ["ada"], p2: ["bo"], A: ["ada"], B: ["cy"] };
    const totals = eventPoints([
      { placings: [{ place: 1, ids: ["p1"] }, { place: 2, ids: ["p2"] }], guestsFor: (id) => guestOf[id] ?? [] },
      // Ada somehow holds both places here: she counts once, at her best.
      { placings: [{ place: 1, ids: ["A"] }, { place: 2, ids: ["B", "p1"] }], guestsFor: (id) => guestOf[id] ?? [] },
      // A phone that joined without the event has no guest and scores nothing.
      { placings: [{ place: 1, ids: ["stranger"] }], guestsFor: (id) => guestOf[id] ?? [] },
    ]);
    assert.deepEqual(Object.fromEntries(totals), { ada: 6, bo: 2, cy: 2 });
  });
});
