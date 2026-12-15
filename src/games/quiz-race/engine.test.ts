import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PlatformActor } from "../../platform/game-plugin.ts";
import { isQuizPackPlayable } from "../quiz/pack.ts";
import { MAX_POINTS, MIN_CORRECT_POINTS, STREAK_STEP } from "../quiz/scoring.ts";
import type { QuizPack } from "../quiz/types.ts";
import { applyRace, createRace, type RaceOptions } from "./engine.ts";
import { quizRace } from "./plugin.ts";
import { STARTER_PACKS } from "./starter-packs.ts";
import { READ_SECONDS, type Command, type RaceState } from "./types.ts";
import { displayView, hostView, playerView } from "./views.ts";

const HOST: PlatformActor = { role: "host" };
const SYS: PlatformActor = { role: "system" };
const player = (id: string): PlatformActor => ({ role: "player", participantId: id, seat: null });
const NOBODY = new Set<string>();
const T0 = 1_000_000;
const SECONDS = 10;
/** When the first question's options open after `start` at T0. */
const OPEN = T0 + READ_SECONDS * 1000;
const DEADLINE = OPEN + SECONDS * 1000;
const OPTIONS: RaceOptions = { seconds: SECONDS, mode: "classic", teams: 0, shuffle: false, friendlyNames: false, twoStep: false };

const PACK: QuizPack = {
  id: "p",
  name: "Test pack",
  description: "",
  questions: [
    { id: "q1", prompt: "Capital of Nigeria?", options: ["Lagos", "Abuja", "Kano"], answers: [1] },
    { id: "q2", prompt: "2 + 2?", options: ["3", "4"], answers: [1], seconds: 5 },
  ],
};

function run(s: RaceState, actor: PlatformActor, cmd: Command, now = T0): RaceState {
  const r = applyRace(s, actor, cmd, now);
  if (!r.ok) throw new Error(`${cmd.type} refused: ${r.error}`);
  return r.state;
}

function refused(s: RaceState, actor: PlatformActor, cmd: Command, now = T0): string {
  const r = applyRace(s, actor, cmd, now);
  assert.equal(r.ok, false, `${cmd.type} should be refused`);
  return r.ok ? "" : r.code;
}

/** Three players in and the first question started at T0. */
function playing(): RaceState {
  let s = createRace("room", "ABCDE", PACK, OPTIONS);
  for (const [id, name] of [["p1", "Ada"], ["p2", "Bo"], ["p3", "Cy"]]) s = run(s, SYS, { type: "join", participantId: id, name, avatar: "fox" });
  return run(s, HOST, { type: "start" });
}

describe("quiz race: a question", () => {
  it("won't start without players", () => {
    assert.equal(refused(createRace("room", "ABCDE", PACK, OPTIONS), HOST, { type: "start" }), "empty");
  });

  it("shows the question first and opens answers after the read time", () => {
    const s = playing();
    assert.equal(s.stage, "question");
    assert.equal(s.opensAt, OPEN);
    assert.equal(s.deadline, DEADLINE);
    assert.equal(refused(s, player("p1"), { type: "answer", choice: 1 }, OPEN - 1), "early");
  });

  it("scores right answers by speed and takes the first tap only", () => {
    let s = playing();
    s = run(s, player("p1"), { type: "answer", choice: 1 }, OPEN);
    assert.equal(refused(s, player("p1"), { type: "answer", choice: 0 }, OPEN + 1), "answered");
    s = run(s, player("p2"), { type: "answer", choice: 0 }, OPEN + 1000);
    s = run(s, player("p3"), { type: "answer", choice: 1 }, DEADLINE - 1);
    // Everyone answered: revealed without waiting for the clock.
    assert.equal(s.stage, "reveal");
    assert.deepEqual(s.results.p1, { correct: true, points: MAX_POINTS });
    assert.deepEqual(s.results.p2, { correct: false, points: 0 });
    assert.ok(s.results.p3.points >= MIN_CORRECT_POINTS && s.results.p3.points < MAX_POINTS);
  });

  it("refuses late answers and lets the clock close the question", () => {
    let s = playing();
    s = run(s, player("p1"), { type: "answer", choice: 1 }, OPEN);
    assert.equal(refused(s, player("p2"), { type: "answer", choice: 1 }, DEADLINE), "expired");
    assert.equal(refused(s, SYS, { type: "timeout" }, DEADLINE - 1), "clock");
    s = run(s, SYS, { type: "timeout" }, DEADLINE);
    assert.equal(s.stage, "reveal");
    assert.equal(s.results.p2.correct, false);
  });

  it("rejects an option the question doesn't have", () => {
    assert.equal(refused(playing(), player("p1"), { type: "answer", choice: 3 }, OPEN), "invalid");
  });
});

describe("quiz race: between questions", () => {
  it("goes reveal → standings → next question, and ends on the last", () => {
    let s = playing();
    s = run(s, HOST, { type: "reveal" });
    s = run(s, HOST, { type: "next" });
    assert.equal(s.stage, "standings");
    s = run(s, HOST, { type: "next" }, T0 + 60_000);
    assert.equal(s.stage, "question");
    assert.equal(s.index, 1);
    // Question 2 sets its own time.
    assert.equal(s.deadline! - s.opensAt!, 5000);
    s = run(s, HOST, { type: "reveal" });
    s = run(s, HOST, { type: "next" });
    assert.equal(s.stage, "final");
    assert.equal(refused(s, HOST, { type: "next" }), "stage");
  });

  it("builds a streak bonus on consecutive right answers and resets it on a miss", () => {
    let s = playing();
    s = run(s, player("p1"), { type: "answer", choice: 1 }, OPEN);
    s = run(s, HOST, { type: "reveal" });
    s = run(s, HOST, { type: "next" });
    const t2 = T0 + 60_000;
    s = run(s, HOST, { type: "next" }, t2);
    const open2 = t2 + READ_SECONDS * 1000;
    s = run(s, player("p1"), { type: "answer", choice: 1 }, open2);
    s = run(s, HOST, { type: "reveal" });
    assert.equal(s.results.p1.points, MAX_POINTS + STREAK_STEP);
    assert.equal(s.streaks.p1, 2);
    assert.equal(s.streaks.p2, 0);
    assert.equal(s.scores.p1, 2 * MAX_POINTS + STREAK_STEP);
  });

  it("lets the host end early, scoring the open question", () => {
    let s = playing();
    s = run(s, player("p1"), { type: "answer", choice: 1 }, OPEN);
    s = run(s, HOST, { type: "finish" });
    assert.equal(s.stage, "final");
    assert.equal(s.scores.p1, MAX_POINTS);
  });

  it("refuses a command from a host screen that is a stage behind", () => {
    const s = playing();
    const r = applyRace(s, HOST, { type: "reveal" }, T0, s.stageId - 1);
    assert.equal(r.ok ? "" : r.code, "stale");
  });
});

describe("quiz race: players", () => {
  it("lets late joiners in at zero and closes the doors at the end", () => {
    let s = playing();
    s = run(s, SYS, { type: "join", participantId: "p4", name: "Di" });
    assert.equal(s.scores.p4, 0);
    s = run(s, HOST, { type: "finish" });
    assert.equal(refused(s, SYS, { type: "join", participantId: "p5", name: "Ed" }), "closed");
  });

  it("reveals once the last player still thinking is removed", () => {
    let s = playing();
    s = run(s, player("p1"), { type: "answer", choice: 1 }, OPEN);
    s = run(s, player("p2"), { type: "answer", choice: 1 }, OPEN);
    s = run(s, SYS, { type: "leave", participantId: "p3" });
    assert.equal(s.stage, "reveal");
    assert.equal("p3" in s.scores, false);
  });

  it("only takes commands from the right sender", () => {
    const s = playing();
    assert.equal(refused(s, player("p1"), { type: "next" }), "forbidden");
    assert.equal(refused(s, HOST, { type: "answer", choice: 1 }, OPEN), "forbidden");
    assert.equal(refused(s, player("p1"), { type: "join", participantId: "x", name: "X" }), "forbidden");
    assert.equal(refused(s, player("stranger"), { type: "answer", choice: 1 }, OPEN), "forbidden");
  });
});

describe("quiz race: what each screen sees", () => {
  it("keeps the answer and everyone's choices off the board and phones while a question is open", () => {
    let s = playing();
    s = run(s, player("p1"), { type: "answer", choice: 1 }, OPEN);
    const board = displayView(s, NOBODY);
    const phone = playerView(s, NOBODY, { participantId: "p2", seat: null });
    for (const view of [board, phone]) {
      assert.equal(view.correct, null);
      assert.equal(view.counts, null);
      assert.equal(view.answeredCount, 1);
      assert.ok(view.players.every((p) => p.gained === null));
      // No answer key anywhere in what is sent.
      assert.equal(JSON.stringify(view).includes('"answer"'), false);
      assert.equal(JSON.stringify(view).includes('"answers"'), false);
    }
    assert.equal(phone.yourAnswer, null);
    assert.equal(phone.yourResult, null);
    // Your own answer comes back to you, and only you.
    assert.equal(playerView(s, NOBODY, { participantId: "p1", seat: null }).yourAnswer, 1);
    // The host runs the room with the key and the live count.
    const host = hostView(s, NOBODY);
    assert.deepEqual(host.answerKey, [1]);
    assert.deepEqual(host.liveCounts, [0, 1, 0]);
  });

  it("shows the answer, the counts and each player's points after the reveal", () => {
    let s = playing();
    s = run(s, player("p1"), { type: "answer", choice: 1 }, OPEN);
    s = run(s, HOST, { type: "reveal" });
    const board = displayView(s, NOBODY);
    assert.deepEqual(board.correct, [1]);
    assert.deepEqual(board.counts, [0, 1, 0]);
    assert.equal(board.players[0].name, "Ada");
    assert.equal(board.players[0].gained, MAX_POINTS);
    const phone = playerView(s, NOBODY, { participantId: "p1", seat: null });
    assert.deepEqual(phone.yourResult, { correct: true, points: MAX_POINTS });
    assert.equal(phone.you?.rank, 1);
  });
});

/** A race on `pack` with these options changed, three players in and question 1 open at T0. */
function playingWith(options: Partial<RaceOptions>, pack: QuizPack = PACK): RaceState {
  let s = createRace("room", "ABCDE", pack, { ...OPTIONS, ...options });
  for (const [id, name] of [["p1", "Ada"], ["p2", "Bo"], ["p3", "Cy"]]) s = run(s, SYS, { type: "join", participantId: id, name });
  return run(s, HOST, { type: "start" });
}

describe("quiz race: question types and points", () => {
  const multi: QuizPack = { ...PACK, questions: [{ id: "m", prompt: "Which are in Africa?", options: ["Kenya", "Peru", "Ghana"], answers: [0, 2] }] };

  it("counts any of several right answers as right", () => {
    let s = playingWith({}, multi);
    s = run(s, player("p1"), { type: "answer", choice: 0 }, OPEN);
    s = run(s, player("p2"), { type: "answer", choice: 2 }, OPEN);
    s = run(s, player("p3"), { type: "answer", choice: 1 }, OPEN);
    assert.deepEqual([s.results.p1.correct, s.results.p2.correct, s.results.p3.correct], [true, true, false]);
    assert.deepEqual(displayView(s, NOBODY).correct, [0, 2]);
  });

  it("doubles a double-points question and scores nothing on a no-points one, leaving the streak alone", () => {
    const pack: QuizPack = { ...PACK, questions: PACK.questions.map((q, i) => ({ ...q, points: i === 0 ? "double" : "none" })) };
    let s = playingWith({}, pack);
    s = run(s, player("p1"), { type: "answer", choice: 1 }, OPEN);
    s = run(s, HOST, { type: "reveal" });
    assert.equal(s.results.p1.points, 2 * MAX_POINTS);
    s = run(s, HOST, { type: "next" });
    const t2 = T0 + 60_000;
    s = run(s, HOST, { type: "next" }, t2);
    s = run(s, player("p1"), { type: "answer", choice: 1 }, t2 + READ_SECONDS * 1000);
    s = run(s, HOST, { type: "reveal" });
    assert.deepEqual(s.results.p1, { correct: true, points: 0 });
    assert.equal(s.scores.p1, 2 * MAX_POINTS);
    assert.equal(s.streaks.p1, 1);
    // Still counted for accuracy.
    assert.equal(s.correct.p1, 2);
  });

  it("keeps a report: answered and right per question, right answers per player", () => {
    let s = playingWith({});
    s = run(s, player("p1"), { type: "answer", choice: 1 }, OPEN);
    s = run(s, player("p2"), { type: "answer", choice: 0 }, OPEN);
    s = run(s, HOST, { type: "finish" });
    const host = hostView(s, NOBODY);
    assert.deepEqual(host.report, [{ number: 1, prompt: "Capital of Nigeria?", players: 3, answered: 2, correct: 1 }]);
    const ada = host.players.find((p) => p.name === "Ada");
    assert.deepEqual([ada?.correctCount, ada?.played], [1, 1]);
  });
});

describe("quiz race: host options", () => {
  it("shuffles the questions once, at the start", () => {
    const many: QuizPack = { ...PACK, questions: Array.from({ length: 6 }, (_, i) => ({ id: `q${i}`, prompt: `Q${i}?`, options: ["a", "b"], answers: [0] })) };
    // A fixed "random" that always picks the first slot reverses the order.
    const s = createRace("room", "ABCDE", many, { ...OPTIONS, shuffle: true }, () => 0);
    assert.notDeepEqual(s.pack.questions.map((q) => q.id), many.questions.map((q) => q.id));
    assert.equal(s.pack.questions.length, 6);
    assert.equal(createRace("room", "ABCDE", many, OPTIONS).pack.questions[0].id, "q0");
  });

  it("gives every phone a different friendly name when asked", () => {
    const s = playingWith({ friendlyNames: true });
    const names = s.players.map((p) => p.name);
    assert.equal(new Set(names).size, 3);
    assert.ok(names.every((n) => /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(n)), names.join());
  });

  it("splits players into even teams and scores each team by its average", () => {
    let s = playingWith({ mode: "teams", teams: 2 });
    assert.deepEqual(s.players.map((p) => p.team), [1, 2, 1]);
    s = run(s, player("p1"), { type: "answer", choice: 1 }, OPEN);
    s = run(s, player("p2"), { type: "answer", choice: 1 }, OPEN);
    s = run(s, HOST, { type: "reveal" });
    const teams = displayView(s, NOBODY).teams;
    // Team 2 (Bo alone, right) beats team 1 (Ada right, Cy silent: half the average).
    assert.deepEqual(teams.map((t) => [t.team, t.score, t.rank]), [[2, MAX_POINTS, 1], [1, MAX_POINTS / 2, 2]]);
    assert.equal(playerView(s, NOBODY, { participantId: "p2", seat: null }).yourTeam?.rank, 1);
  });

  it("holds a phone at 2-Step Join until it taps the TV's pattern, which phones never see", () => {
    let s = createRace("room", "ABCDE", PACK, { ...OPTIONS, twoStep: true }, () => 0.6);
    s = run(s, SYS, { type: "join", participantId: "p1", name: "Ada" });
    assert.equal(s.players.length, 0);
    assert.equal(refused(s, HOST, { type: "start" }), "empty");
    const phone = playerView(s, NOBODY, { participantId: "p1", seat: null });
    assert.equal(phone.pending, true);
    assert.equal("pattern" in phone, false);
    const pattern = displayView(s, NOBODY).pattern;
    assert.ok(pattern);
    assert.equal(refused(s, player("p1"), { type: "verify", pattern: pattern.map((n) => (n + 1) % 4) }), "wrong");
    s = run(s, player("p1"), { type: "verify", pattern });
    assert.deepEqual(s.players.map((p) => p.id), ["p1"]);
    assert.equal(s.pending.length, 0);
  });
});

describe("quiz race: plugin", () => {
  it("ships playable starter packs", () => {
    for (const pack of Object.values(STARTER_PACKS)) assert.equal(isQuizPackPlayable(pack), true, pack.name);
  });

  it("won't start from an unplayable pack", () => {
    const settings = quizRace.settings.parse({});
    assert.equal(quizRace.checkStart?.(settings, PACK), null);
    assert.match(quizRace.checkStart?.(settings, { ...PACK, questions: [] }) ?? "", /isn't ready/);
  });

  it("runs the answer timer only while a question is open", () => {
    const s = playing();
    assert.deepEqual(quizRace.timers(s), { answer: DEADLINE });
    assert.deepEqual(quizRace.timers(run(s, HOST, { type: "reveal" })), { answer: null });
  });

  it("summarises the room for the host's list", () => {
    const s = playing();
    assert.deepEqual(quizRace.summary(s), { phase: "playing", label: "Question 1 of 2", scores: [{ name: "Ada", score: 0 }, { name: "Bo", score: 0 }, { name: "Cy", score: 0 }], detail: "Test pack" });
  });
});
