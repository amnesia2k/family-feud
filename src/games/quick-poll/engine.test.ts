import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PlatformActor } from "../../platform/game-plugin.ts";
import { applyPoll, createPoll } from "./engine.ts";
import { quickPoll } from "./plugin.ts";
import type { Command, PollState } from "./types.ts";
import { displayView, hostView, playerView } from "./views.ts";

const HOST: PlatformActor = { role: "host" };
const SYS: PlatformActor = { role: "system" };
const player = (id: string): PlatformActor => ({ role: "player", participantId: id, seat: null });
const NOBODY = new Set<string>();
const T0 = 1_000_000;

function run(s: PollState, actor: PlatformActor, cmd: Command, now = T0): PollState {
  const r = applyPoll(s, actor, cmd, now);
  if (!r.ok) throw new Error(`${cmd.type} refused: ${r.error}`);
  return r.state;
}

function refused(s: PollState, actor: PlatformActor, cmd: Command, now = T0): string {
  const r = applyPoll(s, actor, cmd, now);
  assert.equal(r.ok, false, `${cmd.type} should be refused`);
  return r.ok ? "" : r.code;
}

/** Three players in, a poll open for 10 seconds. */
function voting(): PollState {
  let s = createPoll("room", "ABCDE");
  for (const [id, name] of [["p1", "Ada"], ["p2", "Bo"], ["p3", "Cy"]]) s = run(s, SYS, { type: "join", participantId: id, name, avatar: "fox" });
  return run(s, HOST, { type: "ask", poll: { question: "Jollof or fried rice?", options: ["Jollof", "Fried rice", "Both"], seconds: 10 } });
}

describe("quick poll", () => {
  it("collects votes, reveals the tally and scores the crowd favourite", () => {
    let s = voting();
    assert.equal(s.deadline, T0 + 10_000);
    s = run(s, player("p1"), { type: "vote", option: 0 });
    s = run(s, player("p2"), { type: "vote", option: 1 });
    s = run(s, player("p2"), { type: "vote", option: 0 }); // changed their mind
    s = run(s, player("p3"), { type: "vote", option: 2 });
    s = run(s, HOST, { type: "reveal" });
    assert.equal(s.stage, "revealed");
    assert.deepEqual(displayView(s, NOBODY).tally, [2, 0, 1]);
    assert.deepEqual(displayView(s, NOBODY).favourites, [0]);
    assert.deepEqual(s.scores, { p1: 1, p2: 1, p3: 0 });
    assert.deepEqual(
      displayView(s, NOBODY).players.map((p) => [p.name, p.rank]),
      [["Ada", 1], ["Bo", 1], ["Cy", 3]],
    );
  });

  it("the board and phones never see the tally or others' votes while voting", () => {
    let s = run(voting(), player("p1"), { type: "vote", option: 1 });
    const board = displayView(s, NOBODY);
    assert.equal(board.tally, null);
    assert.equal(board.favourites, null);
    assert.equal(board.votedCount, 1);
    assert.ok(!JSON.stringify(board).includes('"votes"'));
    const other = playerView(s, NOBODY, { participantId: "p2", seat: null });
    assert.equal(other.tally, null);
    assert.equal(other.yourVote, null);
    assert.equal(playerView(s, NOBODY, { participantId: "p1", seat: null }).yourVote, 1);
    // The host does see the live count.
    assert.deepEqual(hostView(s, NOBODY).liveTally, [0, 1, 0]);
    s = run(s, HOST, { type: "reveal" });
    assert.deepEqual(playerView(s, NOBODY, { participantId: "p2", seat: null }).tally, [0, 1, 0]);
  });

  it("the clock closes voting: late votes are refused and the timeout reveals", () => {
    const s = voting();
    assert.deepEqual(quickPoll.timers(s), { vote: T0 + 10_000 });
    assert.equal(refused(s, player("p1"), { type: "vote", option: 0 }, T0 + 10_000), "expired");
    assert.equal(refused(s, SYS, { type: "timeout" }, T0 + 9_999), "clock");
    const after = run(s, SYS, quickPoll.timeout("vote"), T0 + 10_000);
    assert.equal(after.stage, "revealed");
    assert.deepEqual(quickPoll.timers(after), { vote: null });
    // Nobody voted: no favourite, no points.
    assert.equal(displayView(after, NOBODY).favourites, null);
    assert.deepEqual(after.scores, { p1: 0, p2: 0, p3: 0 });
  });

  it("only the right actor may act, and stale host screens are refused", () => {
    const s = voting();
    assert.equal(refused(s, player("p1"), { type: "reveal" }), "forbidden");
    assert.equal(refused(s, HOST, { type: "vote", option: 0 }), "forbidden");
    assert.equal(refused(s, player("p9"), { type: "vote", option: 0 }), "forbidden");
    assert.equal(refused(s, player("p1"), { type: "vote", option: 3 }), "invalid");
    assert.equal(refused(s, player("p1"), { type: "join", participantId: "p1", name: "x" }), "forbidden");
    const r = applyPoll(s, HOST, { type: "reveal" }, T0, s.stageId - 1);
    assert.equal(r.ok ? "" : r.code, "stale");
  });

  it("players join with an avatar, can change it, and leave with their vote", () => {
    let s = voting();
    assert.equal(refused(s, SYS, { type: "avatar", participantId: "p1", avatar: "not-an-avatar" }), "invalid");
    s = run(s, SYS, { type: "avatar", participantId: "p1", avatar: "crown" });
    assert.equal(s.players[0].avatar, "crown");
    s = run(s, player("p1"), { type: "vote", option: 0 });
    s = run(s, SYS, { type: "leave", participantId: "p1" });
    assert.equal(s.players.length, 2);
    assert.equal(displayView(s, NOBODY).votedCount, 0);
  });

  it("finishing closes the game to new players", () => {
    const s = run(voting(), HOST, { type: "finish" });
    assert.equal(s.stage, "finished");
    assert.equal(quickPoll.join.mode === "players" && quickPoll.join.open(s), false);
    assert.equal(quickPoll.summary(s).phase, "finished");
  });
});
