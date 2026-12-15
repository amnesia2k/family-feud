import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PlatformActor } from "../../platform/game-plugin.ts";
import { applyWords, createGame, type WordOptions } from "./engine.ts";
import { fillWordImportDefaults, isWordPackPlayable, parseWordPack, validateWordPack } from "./pack.ts";
import { guessTheWord } from "./plugin.ts";
import { STARTER_PACKS } from "./starter-packs.ts";
import { MIN_WORDS, type Command, type WordPack, type WordState } from "./types.ts";
import { displayView, hostView, playerView } from "./views.ts";

const HOST: PlatformActor = { role: "host" };
const SYS: PlatformActor = { role: "system" };
const player = (id: string): PlatformActor => ({ role: "player", participantId: id, seat: null });
const me = (id: string) => ({ participantId: id, seat: null });
const NOBODY = new Set<string>();
const T0 = 1_000_000;
const SECONDS = 30;
const DEADLINE = T0 + SECONDS * 1000;
const OPTIONS: WordOptions = { mode: "describe", teams: 2, seconds: SECONDS, rounds: 2, passes: 1 };
/** No shuffle: the deck plays in pack order, so tests know the next word. */
const IN_ORDER = () => 0.999999;

const WORDS = Array.from({ length: MIN_WORDS }, (_, i) => `Word ${i + 1}`);
const PACK: WordPack = { id: "p", name: "Test words", description: "", words: WORDS };

function run(s: WordState, actor: PlatformActor, cmd: Command, now = T0): WordState {
  const r = applyWords(s, actor, cmd, now);
  if (!r.ok) throw new Error(`${cmd.type} refused: ${r.error}`);
  return r.state;
}

function refused(s: WordState, actor: PlatformActor, cmd: Command, now = T0): string {
  const r = applyWords(s, actor, cmd, now);
  assert.equal(r.ok, false, `${cmd.type} should be refused`);
  return r.ok ? "" : r.code;
}

/** Four players in two teams (Ada and Cy on team 1, Bo and Di on team 2). */
function lobby(options: WordOptions = OPTIONS): WordState {
  let s = createGame("room", "ABCDE", PACK, options, IN_ORDER);
  for (const [id, name] of [["p1", "Ada"], ["p2", "Bo"], ["p3", "Cy"], ["p4", "Di"]]) s = run(s, SYS, { type: "join", participantId: id, name });
  return s;
}

/** The first turn on the clock from T0: team 1, Ada giving clues. */
function onTheClock(options: WordOptions = OPTIONS): WordState {
  return run(run(lobby(options), HOST, { type: "start" }), player("p1"), { type: "go" });
}

describe("guess the word: setting up", () => {
  it("deals phones into teams evenly", () => {
    const s = lobby();
    assert.deepEqual(
      s.players.map((p) => p.team),
      [1, 2, 1, 2],
    );
  });

  it("won't start until every team has a player", () => {
    let s = createGame("room", "ABCDE", PACK, OPTIONS, IN_ORDER);
    s = run(s, SYS, { type: "join", participantId: "p1", name: "Ada" });
    assert.equal(refused(s, HOST, { type: "start" }), "empty");
  });

  it("names the first team and its clue giver, and waits for go", () => {
    const s = run(lobby(), HOST, { type: "start" });
    assert.equal(s.stage, "ready");
    assert.equal(s.turn, 1);
    assert.equal(s.giverId, "p1");
    assert.equal(s.deadline, null);
  });

  it("deals each word once, even if the pack lists it twice", () => {
    const s = createGame("room", "ABCDE", { ...PACK, words: [...WORDS, "word 1", " Word 2 "] }, OPTIONS);
    assert.equal(s.deck.length, WORDS.length);
  });
});

describe("guess the word: a turn", () => {
  it("lets only the clue giver (or the host) start the clock", () => {
    const s = run(lobby(), HOST, { type: "start" });
    assert.equal(refused(s, player("p3"), { type: "go" }), "forbidden");
    assert.equal(refused(s, player("p2"), { type: "go" }), "forbidden");
    const going = run(s, player("p1"), { type: "go" });
    assert.equal(going.stage, "turn");
    assert.equal(going.deadline, DEADLINE);
  });

  it("scores a word the team gets and moves to the next", () => {
    const s = run(onTheClock(), player("p1"), { type: "correct", card: 0 });
    assert.deepEqual(s.scores, [1, 0]);
    assert.equal(s.next, 1);
    assert.deepEqual(s.turnWords, [{ word: "Word 1", correct: true }]);
  });

  it("ignores a double tap on the same word", () => {
    const s = run(onTheClock(), player("p1"), { type: "correct", card: 0 });
    assert.equal(refused(s, HOST, { type: "correct", card: 0 }), "stale");
    assert.deepEqual(s.scores, [1, 0]);
  });

  it("limits passes per turn", () => {
    const s = run(onTheClock(), player("p1"), { type: "pass", card: 0 });
    assert.equal(s.passes, 1);
    assert.equal(refused(s, player("p1"), { type: "pass", card: 1 }), "passes");
  });

  it("allows any number of passes when there is no limit", () => {
    let s = onTheClock({ ...OPTIONS, passes: null });
    for (let card = 0; card < 5; card += 1) s = run(s, player("p1"), { type: "pass", card });
    assert.equal(s.passes, 5);
  });

  it("refuses taps from guessers and the other team", () => {
    const s = onTheClock();
    assert.equal(refused(s, player("p3"), { type: "correct", card: 0 }), "forbidden");
    assert.equal(refused(s, player("p2"), { type: "correct", card: 0 }), "forbidden");
  });

  it("refuses a tap that lands after the deadline", () => {
    assert.equal(refused(onTheClock(), player("p1"), { type: "correct", card: 0 }, DEADLINE), "expired");
  });

  it("ends on the clock, showing the word left on the phone as missed", () => {
    let s = run(onTheClock(), player("p1"), { type: "correct", card: 0 });
    assert.equal(refused(s, SYS, { type: "timeout" }, DEADLINE - 1), "clock");
    s = run(s, SYS, { type: "timeout" }, DEADLINE);
    assert.equal(s.stage, "review");
    assert.deepEqual(s.turnWords, [
      { word: "Word 1", correct: true },
      { word: "Word 2", correct: false },
    ]);
    // The next turn starts on a fresh word.
    assert.equal(s.next, 2);
    assert.deepEqual(s.history, [{ team: 1, giver: "Ada", correct: 1, passed: 0 }]);
  });

  it("ends the turn early when the pack runs out", () => {
    let s = onTheClock({ ...OPTIONS, passes: null });
    for (let card = 0; card < WORDS.length; card += 1) s = run(s, player("p1"), { type: "correct", card });
    assert.equal(s.stage, "review");
    assert.equal(s.scores[0], WORDS.length);
    // No words left: the game ends instead of starting a turn nobody can play.
    assert.equal(run(s, HOST, { type: "next" }).stage, "final");
  });

  it("lets the host fix a word in the review", () => {
    let s = run(onTheClock(), player("p1"), { type: "correct", card: 0 });
    s = run(s, SYS, { type: "timeout" }, DEADLINE);
    s = run(s, HOST, { type: "fix", index: 1 });
    assert.deepEqual(s.scores, [2, 0]);
    s = run(s, HOST, { type: "fix", index: 0 });
    assert.deepEqual(s.scores, [1, 0]);
    assert.equal(s.history[0].correct, 1);
  });
});

describe("guess the word: rotation and the end", () => {
  /** Plays a turn out: go, then the clock runs out. */
  function playTurn(s: WordState, giver: string): WordState {
    s = run(s, player(giver), { type: "go" });
    s = run(s, SYS, { type: "timeout" }, s.deadline ?? T0);
    return s;
  }

  it("alternates teams and rotates the clue giver within each team", () => {
    let s = run(lobby(), HOST, { type: "start" });
    const givers: string[] = [];
    for (let turn = 1; turn <= 4; turn += 1) {
      givers.push(s.giverId ?? "");
      s = playTurn(s, s.giverId ?? "");
      if (turn < 4) s = run(s, HOST, { type: "next" });
    }
    assert.deepEqual(givers, ["p1", "p2", "p3", "p4"]);
    // Two rounds of two teams: that was the last turn.
    assert.equal(run(s, HOST, { type: "next" }).stage, "final");
  });

  it("lets the host hand the turn to someone else on the team", () => {
    const s = run(run(lobby(), HOST, { type: "start" }), HOST, { type: "skip" });
    assert.equal(s.stage, "ready");
    assert.equal(s.giverId, "p3");
  });

  it("skips a team's turn when nobody else can give clues", () => {
    let s = createGame("room", "ABCDE", PACK, OPTIONS, IN_ORDER);
    s = run(s, SYS, { type: "join", participantId: "p1", name: "Ada" });
    s = run(s, SYS, { type: "join", participantId: "p2", name: "Bo" });
    s = run(run(s, HOST, { type: "start" }), HOST, { type: "skip" });
    assert.equal(s.turn, 2);
    assert.equal(s.giverId, "p2");
  });

  it("ends the turn if the clue giver leaves mid-turn, and names them in the history", () => {
    const s = run(onTheClock(), SYS, { type: "leave", participantId: "p1" });
    assert.equal(s.stage, "review");
    assert.equal(s.history[0].giver, "Ada");
  });

  it("hands the turn on if the clue giver leaves before the clock starts", () => {
    const s = run(run(lobby(), HOST, { type: "start" }), SYS, { type: "leave", participantId: "p1" });
    assert.equal(s.giverId, "p3");
  });

  it("lets the host end the game at any point", () => {
    const s = run(onTheClock(), HOST, { type: "finish" });
    assert.equal(s.stage, "final");
    assert.equal(refused(s, SYS, { type: "join", participantId: "p9", name: "Late" }), "closed");
  });

  it("refuses a host command sent from a stale screen", () => {
    const s = run(lobby(), HOST, { type: "start" });
    assert.equal(applyWords(s, HOST, { type: "go" }, T0, s.stageId - 1).ok, false);
  });
});

describe("guess the word: hidden words", () => {
  it("shows the word in play only on the clue giver's phone", () => {
    const s = onTheClock();
    assert.equal(playerView(s, NOBODY, me("p1")).word, "Word 1");
    assert.equal(playerView(s, NOBODY, me("p1")).role, "giver");
    for (const id of ["p2", "p3", "p4"]) assert.equal(playerView(s, NOBODY, me(id)).word, null);
    assert.equal(playerView(s, NOBODY, me("p3")).role, "guesser");
    assert.equal(playerView(s, NOBODY, me("p2")).role, "watcher");
    for (const view of [displayView(s, NOBODY), hostView(s, NOBODY), playerView(s, NOBODY, me("p3"))]) {
      assert.ok(!JSON.stringify(view).includes("Word 1"), "the word leaked");
    }
  });

  it("keeps the turn's words off every screen until the clock stops", () => {
    let s = run(onTheClock(), player("p1"), { type: "correct", card: 0 });
    for (const view of [displayView(s, NOBODY), hostView(s, NOBODY), playerView(s, NOBODY, me("p2"))]) {
      assert.equal(view.turnWords, null);
      assert.equal(view.turnCorrect, 1);
      assert.ok(!JSON.stringify(view).includes("Word 1"), "a guessed word leaked mid-turn");
    }
    s = run(s, SYS, { type: "timeout" }, DEADLINE);
    assert.equal(displayView(s, NOBODY).turnWords?.length, 2);
    assert.equal(playerView(s, NOBODY, me("p1")).word, null);
  });

  it("never sends the deck to any screen", () => {
    const s = onTheClock();
    for (const view of [displayView(s, NOBODY), hostView(s, NOBODY), playerView(s, NOBODY, me("p1"))]) {
      assert.ok(!JSON.stringify(view).includes("Word 2"), "an upcoming word leaked");
    }
  });
});

describe("guess the word: packs", () => {
  it("ships playable starter packs", () => {
    for (const pack of Object.values(STARTER_PACKS)) {
      assert.ok(isWordPackPlayable(pack), `${pack.name} isn't playable`);
      assert.deepEqual(validateWordPack(pack), [], `${pack.name} has issues`);
      assert.ok("pack" in parseWordPack(pack), `${pack.name} doesn't parse`);
    }
  });

  it("needs enough different words to play", () => {
    assert.equal(isWordPackPlayable({ ...PACK, words: WORDS.slice(1) }), false);
    assert.equal(isWordPackPlayable({ ...PACK, words: [...WORDS.slice(1), "word 2"] }), false);
  });

  it("imports AI-written lists under other keys, trimmed", () => {
    const filled = fillWordImportDefaults({ prompts: [" Lagos ", "", "Suya"] });
    const parsed = parseWordPack({ id: "x", ...(filled as object) });
    assert.ok("pack" in parsed);
    if ("pack" in parsed) {
      assert.deepEqual(parsed.pack.words, ["Lagos", "Suya"]);
      assert.equal(parsed.pack.name, "Imported words");
    }
  });

  it("refuses to start with a pack that isn't ready", () => {
    assert.ok(guessTheWord.checkStart?.(guessTheWord.settings.parse({}), { ...PACK, words: [] }));
    assert.equal(guessTheWord.checkStart?.(guessTheWord.settings.parse({}), PACK), null);
  });
});
