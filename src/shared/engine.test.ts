import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyCommand, createGame } from "./engine.ts";
import type { Actor, Command, HostCommand } from "./protocol.ts";
import { DEFAULT_RULES, RULE_PRESETS, RULES, type GameRules } from "./rules.ts";
import { STARTER_PACK } from "./starter-pack.ts";
import type { GameState, Pack, TeamId } from "./types.ts";
import { publicView, teamView } from "./views.ts";

const HOST: Actor = { role: "host" };
const SYS: Actor = { role: "system" };
const team = (t: TeamId): Actor => ({ role: "team", team: t });
const presence = { A: true, B: true, display: true };

const PARTY = RULE_PRESETS.find((p) => p.id === "party")!.rules;

function game(pack: Pack = STARTER_PACK, rules?: GameRules): GameState {
  let s = createGame({ roomId: "r1", code: "ABCDE", pack, teamNames: ["Lions", "Tigers"], rules, now: 0 });
  s = ok(s, SYS, { type: "claimTeam", team: "A" });
  s = ok(s, SYS, { type: "claimTeam", team: "B" });
  return s;
}

function ok(s: GameState, actor: Actor, cmd: Command, now = 0): GameState {
  const r = applyCommand(s, actor, cmd, now);
  if (!r.ok) assert.fail(`${cmd.type} rejected: ${r.error}`);
  return r.state;
}

function rejected(s: GameState, actor: Actor, cmd: Command, now = 0, seen?: number) {
  const r = applyCommand(s, actor, cmd, now, seen);
  assert.equal(r.ok, false, `${cmd.type} should be rejected`);
  return r.ok ? "" : r.code;
}

const host = (s: GameState, cmd: HostCommand, now = 0) => ok(s, HOST, cmd, now);
const ans = (s: GameState, rank: number) => s.pack.main[s.round!.index].answers[rank - 1].id;
const windowId = (s: GameState) => (s.stage === "suddenDeath" ? s.suddenDeath!.faceoff.windowId : s.round!.faceoff.windowId);
const buzz = (s: GameState, t: TeamId) => ok(s, team(t), { type: "buzz", windowId: windowId(s) });

/** Face-off where `t` buzzes and names the No. 1 answer. */
function winFaceoff(s: GameState, t: TeamId, choice: "play" | "pass" = "play") {
  s = host(s, { type: "openBuzzers" });
  s = buzz(s, t);
  s = host(s, { type: "faceoffJudge", answerId: ans(s, 1) });
  return host(s, { type: "playOrPass", choice });
}

function clearBoard(s: GameState) {
  const q = s.pack.main[s.round!.index];
  for (const a of q.answers) if (!s.round!.revealed.includes(a.id)) s = host(s, { type: "reveal", answerId: a.id });
  return s;
}

describe("lobby", () => {
  it("needs both teams before starting", () => {
    let s = createGame({ roomId: "r", code: "C", pack: STARTER_PACK, teamNames: ["A", "B"], now: 0 });
    s = ok(s, SYS, { type: "claimTeam", team: "A" });
    assert.equal(rejected(s, HOST, { type: "start" }), "teams");
    assert.equal(rejected(s, SYS, { type: "claimTeam", team: "A" }), "taken");
  });

  it("only the moderator can run the game and only teams can buzz", () => {
    const s = game();
    assert.equal(rejected(s, team("A"), { type: "start" }), "forbidden");
    assert.equal(rejected(s, HOST, { type: "buzz", windowId: "x" } as Command), "forbidden");
  });

  it("starts round one at 1×", () => {
    const s = host(game(), { type: "start" });
    assert.equal(s.stage, "faceoff");
    assert.equal(s.round!.multiplier, 1);
  });
});

describe("team avatars", () => {
  it("a team picks its look when it joins, and can change it", () => {
    let s = createGame({ roomId: "r1", code: "ABCDE", pack: STARTER_PACK, teamNames: ["Lions", "Tigers"], now: 0 });
    s = ok(s, SYS, { type: "claimTeam", team: "A", avatar: "lion" });
    assert.equal(s.teams.A.avatar, "lion");
    s = ok(s, SYS, { type: "setAvatar", team: "A", avatar: "rocket" });
    assert.equal(s.teams.A.avatar, "rocket");
    assert.equal(publicView(s, presence).teams.A.avatar, "rocket");
  });

  it("rejects a look we don't offer, or the other team's", () => {
    let s = game();
    s = ok(s, SYS, { type: "setAvatar", team: "A", avatar: "fox" });
    assert.equal(rejected(s, SYS, { type: "setAvatar", team: "B", avatar: "fox" }), "avatarTaken");
    assert.equal(rejected(s, SYS, { type: "setAvatar", team: "B", avatar: "<b>" }), "invalid");
  });

  it("only the system (a team's own phone, checked by token) may set it", () => {
    assert.equal(rejected(game(), HOST, { type: "setAvatar", team: "A", avatar: "fox" }), "forbidden");
  });
});

describe("buzzer", () => {
  it("locks the first buzz; later and stale buzzes do not change the winner", () => {
    let s = host(host(game(), { type: "start" }), { type: "openBuzzers" });
    const w = windowId(s);
    s = ok(s, team("B"), { type: "buzz", windowId: w });
    assert.equal(rejected(s, team("A"), { type: "buzz", windowId: w }), "locked");
    assert.equal(rejected(s, team("B"), { type: "buzz", windowId: w }), "locked");
    assert.equal(rejected(s, team("A"), { type: "buzz", windowId: "old-window" }), "stale");
    assert.equal(s.round!.faceoff.buzzed, "B");
  });

  it("rejects buzzes before buzzers open", () => {
    const s = host(game(), { type: "start" });
    assert.equal(rejected(s, team("A"), { type: "buzz", windowId: windowId(s) }), "locked");
  });

  it("reopening issues a new window id", () => {
    let s = host(host(game(), { type: "start" }), { type: "openBuzzers" });
    const w1 = windowId(s);
    s = host(s, { type: "openBuzzers" });
    assert.notEqual(windowId(s), w1);
    assert.equal(rejected(s, team("A"), { type: "buzz", windowId: w1 }), "stale");
  });

  it("rejects host commands from a stale stage", () => {
    const s = host(game(), { type: "start" });
    assert.equal(rejected(s, HOST, { type: "openBuzzers" }, 0, s.stageId - 1), "stale");
  });
});

describe("face-off", () => {
  const started = () => host(host(game(), { type: "start" }), { type: "openBuzzers" });

  it("No. 1 answer wins immediately", () => {
    let s = buzz(started(), "A");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 1) });
    assert.equal(s.stage, "playOrPass");
    assert.equal(s.round!.faceoffWinner, "A");
  });

  it("other team wins with a higher answer", () => {
    let s = buzz(started(), "A");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 3) });
    assert.equal(s.stage, "faceoff");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 2) });
    assert.equal(s.round!.faceoffWinner, "B");
  });

  it("first team keeps control when the other answer ranks lower or misses", () => {
    let s = buzz(started(), "A");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 2) });
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 4) });
    assert.equal(s.round!.faceoffWinner, "A");

    let t = buzz(started(), "B");
    t = host(t, { type: "faceoffJudge", answerId: ans(t, 5) });
    t = host(t, { type: "faceoffJudge", answerId: null });
    assert.equal(t.round!.faceoffWinner, "B");
  });

  it("first miss lets the other team win with any board answer", () => {
    let s = buzz(started(), "A");
    s = host(s, { type: "faceoffJudge", answerId: null });
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 6) });
    assert.equal(s.round!.faceoffWinner, "B");
  });

  it("double miss goes down the line, alternating from the team that buzzed", () => {
    let s = buzz(started(), "A");
    const w = windowId(s);
    s = host(s, { type: "faceoffJudge", answerId: null });
    s = host(s, { type: "faceoffJudge", answerId: null });
    assert.equal(s.stage, "faceoff");
    assert.equal(s.round!.faceoff.resets, 1);
    assert.equal(windowId(s), w, "no new buzzer window");
    assert.equal(rejected(s, HOST, { type: "openBuzzers" }), "faceoff");
    assert.equal(publicView(s, presence).round!.buzzer.answering, "A");
    assert.equal(publicView(s, presence).round!.buzzer.downLine, true);

    // Misses keep alternating sides without ending the face-off.
    s = host(s, { type: "faceoffJudge", answerId: null });
    assert.equal(publicView(s, presence).round!.buzzer.answering, "B");
    s = host(s, { type: "faceoffJudge", answerId: null });
    assert.equal(publicView(s, presence).round!.buzzer.answering, "A");
    assert.equal(s.stage, "faceoff");
    assert.deepEqual(s.round!.scored, []);
  });

  it("down the line, the first answer on the board wins control outright", () => {
    assert.equal(RULES.faceoffDownLineFirstAnswerWins, true);
    let s = buzz(started(), "A");
    s = host(s, { type: "faceoffJudge", answerId: null });
    s = host(s, { type: "faceoffJudge", answerId: null });
    s = host(s, { type: "faceoffJudge", answerId: null }); // A misses
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 6) }); // B finds the lowest answer
    assert.equal(s.stage, "playOrPass", "A gets no chance to beat it");
    assert.equal(s.round!.faceoffWinner, "B");
    assert.deepEqual(s.round!.scored, [ans(s, 6)], "the answer stays in the pot");
  });

  it("the opening pair still compares answers before going down the line", () => {
    let s = buzz(started(), "B");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 4) }); // B: No. 4
    assert.equal(s.stage, "faceoff");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 2) }); // A beats it
    assert.equal(s.round!.faceoffWinner, "A");
  });

  it("down the line, the No. 1 answer wins immediately", () => {
    let s = buzz(started(), "A");
    s = host(s, { type: "faceoffJudge", answerId: null });
    s = host(s, { type: "faceoffJudge", answerId: null });
    s = host(s, { type: "faceoffJudge", answerId: null }); // A misses
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 1) }); // B finds No. 1
    assert.equal(s.stage, "playOrPass");
    assert.equal(s.round!.faceoffWinner, "B");
  });

  it("an already revealed answer cannot score again", () => {
    let s = buzz(started(), "A");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 2) });
    assert.equal(rejected(s, HOST, { type: "faceoffJudge", answerId: ans(s, 2) }), "revealed");
  });

  it("keeps face-off answers in the pot after a pass", () => {
    let s = buzz(started(), "A");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 2) });
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 3) });
    s = host(s, { type: "playOrPass", choice: "pass" });
    assert.equal(s.round!.control, "B");
    assert.equal(s.stage, "play");
    assert.deepEqual(s.round!.revealed, [ans(s, 2), ans(s, 3)]);
    const v = publicView(s, presence);
    assert.equal(v.round!.pot, 22 + 15);
  });
});

describe("regular play and steals", () => {
  const playing = (choice: "play" | "pass" = "play") => winFaceoff(host(game(), { type: "start" }), "A", choice);

  it("clearing the board awards the pot to the playing team once", () => {
    const s = clearBoard(playing());
    assert.equal(s.stage, "roundResult");
    assert.equal(s.teams.A.score, 31 + 22 + 15 + 12 + 8 + 5 + 4 + 3);
    assert.equal(s.teams.B.score, 0);
    assert.equal(rejected(s, HOST, { type: "reveal", answerId: ans(s, 1) }), "stage");
  });

  it("third strike opens exactly one steal; a failed steal pays the playing team", () => {
    let s = playing();
    s = host(s, { type: "reveal", answerId: ans(s, 2) });
    for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
    assert.equal(s.stage, "steal");
    assert.equal(rejected(s, HOST, { type: "strike" }), "stage");
    s = host(s, { type: "stealJudge", answerId: null });
    assert.equal(s.teams.A.score, 31 + 22);
    assert.equal(s.teams.B.score, 0);
    assert.equal(rejected(s, HOST, { type: "stealJudge", answerId: null }), "stage");
  });

  it("a successful steal reveals the answer but pays only the banked pot", () => {
    let s = playing();
    for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
    s = host(s, { type: "stealJudge", answerId: ans(s, 4) });
    assert.equal(DEFAULT_RULES.stealAnswerAddsToPot, false);
    assert.equal(s.teams.B.score, 31);
    assert.equal(s.teams.A.score, 0);
    assert.equal(s.round!.awardedTo, "B");
    assert.ok(s.round!.revealed.includes(ans(s, 4)));
  });

  it("passing gives the board to the other team", () => {
    let s = playing("pass");
    for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
    s = host(s, { type: "stealJudge", answerId: ans(s, 2) });
    assert.equal(s.round!.awardedTo, "A");
  });

  it("revealing remaining answers afterwards scores nothing", () => {
    let s = playing();
    for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
    s = host(s, { type: "stealJudge", answerId: null });
    const before = s.teams.A.score;
    s = host(s, { type: "revealRemaining" });
    assert.equal(s.teams.A.score, before);
    assert.equal(s.round!.revealed.length, s.pack.main[0].answers.length);
  });
});

describe("multipliers, target, and Sudden Death", () => {
  it("applies 1×, 1×, 2×, 3× by default and checks the target only after an award", () => {
    assert.deepEqual(DEFAULT_RULES.multipliers, [1, 1, 2, 3]);
    let s = host(game(), { type: "start" });
    const pots: number[] = [];
    for (let round = 0; round < DEFAULT_RULES.multipliers.length; round++) {
      assert.equal(s.round!.multiplier, DEFAULT_RULES.multipliers[round]);
      s = winFaceoff(s, round % 2 === 0 ? "A" : "B");
      s = clearBoard(s);
      pots.push(s.round!.awardedPoints);
      const base = s.pack.main[round].answers.reduce((n, a) => n + a.points, 0);
      assert.equal(s.round!.awardedPoints, base * DEFAULT_RULES.multipliers[round]);
      if (s.winner) break;
      s = host(s, { type: "next" });
    }
    // Every board totals 100: A takes 100, B takes 100, then A takes 100×2 = 300 in round 3.
    assert.deepEqual(pots, [100, 100, 200]);
    assert.equal(s.teams.A.score, 300);
    assert.equal(s.winner, "A");
    assert.equal(s.stage, "roundResult");
    s = host(s, { type: "next" });
    assert.equal(s.stage, "fmSetup");
  });

  it("reaching exactly 300 wins", () => {
    let s = host(game(), { type: "start" });
    s = host(s, { type: "adjustScore", team: "A", delta: 300 - 31 });
    assert.equal(s.winner, null, "score corrections do not end the game by themselves");
    s = winFaceoff(s, "A");
    for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
    s = host(s, { type: "stealJudge", answerId: null });
    assert.equal(s.teams.A.score, 300);
    assert.equal(s.winner, "A");
  });

  function toSuddenDeath() {
    let s = host(game(), { type: "start" });
    for (let round = 0; round < DEFAULT_RULES.multipliers.length; round++) {
      s = winFaceoff(s, "A");
      for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
      s = host(s, { type: "stealJudge", answerId: null });
      s = host(s, { type: "next" });
    }
    return s;
  }

  it("enters Sudden Death when nobody reaches the target after four rounds", () => {
    const s = toSuddenDeath();
    assert.equal(s.stage, "suddenDeath");
    // A earned 31 + 34 + 38×2 + 41×3 = 264.
    assert.equal(s.teams.A.score, 264);
    assert.equal(s.winner, null);
  });

  it("only the top answer wins Sudden Death; the other side answers after a miss", () => {
    let s = host(toSuddenDeath(), { type: "openBuzzers" });
    s = buzz(s, "A");
    s = host(s, { type: "sdJudge", hit: false });
    assert.equal(s.suddenDeath!.winner, null);
    s = host(s, { type: "sdJudge", hit: true });
    assert.equal(s.winner, "B");
    assert.equal(s.teams.B.score, s.pack.suddenDeath[0].answers[0].points * DEFAULT_RULES.suddenDeathMultiplier);
    s = host(s, { type: "next" });
    assert.equal(s.stage, "fmSetup");
  });

  it("when both miss, the next pair faces off on the same question", () => {
    let s = host(toSuddenDeath(), { type: "openBuzzers" });
    s = buzz(s, "A");
    s = host(s, { type: "sdJudge", hit: false });
    s = host(s, { type: "sdJudge", hit: false });
    assert.equal(s.suddenDeath!.questionIndex, 0);
    assert.equal(s.suddenDeath!.faceoff.buzzed, null);
    assert.equal(s.winner, null);
    s = host(s, { type: "openBuzzers" });
    s = buzz(s, "B");
    s = host(s, { type: "sdJudge", hit: true });
    assert.equal(s.winner, "B");
  });

  it("the moderator can switch questions, but not mid face-off", () => {
    let s = host(toSuddenDeath(), { type: "openBuzzers" });
    assert.equal(rejected(s, HOST, { type: "sdNextQuestion" }), "faceoff");
    s = buzz(s, "A");
    assert.equal(rejected(s, HOST, { type: "sdNextQuestion" }), "faceoff");
    s = host(s, { type: "sdJudge", hit: false });
    s = host(s, { type: "sdJudge", hit: false });
    s = host(s, { type: "sdNextQuestion" });
    assert.equal(s.suddenDeath!.questionIndex, 1);
  });

  it("victory and scoring are separate: the winner wins even below the target", () => {
    let s = host(toSuddenDeath(), { type: "openBuzzers" });
    s = buzz(s, "B");
    s = host(s, { type: "sdJudge", hit: true });
    assert.ok(s.teams.B.score < DEFAULT_RULES.target);
    assert.equal(s.winner, "B");
    assert.equal(host(s, { type: "next" }).stage, "fmSetup");
  });

  it("keeps going when the prepared questions run out: the moderator writes another one", () => {
    let s = toSuddenDeath();
    const extra: HostCommand = { type: "sdAddQuestion", prompt: "Name a colour.", answer: { label: "Blue", points: 40, aliases: ["navy"] } };
    assert.equal(rejected(s, HOST, extra), "stage");
    const prepared = s.pack.suddenDeath.length;
    for (let i = 0; i < prepared; i++) {
      s = host(s, { type: "openBuzzers" });
      s = buzz(s, "A");
      s = host(s, { type: "sdJudge", hit: false });
      s = host(s, { type: "sdJudge", hit: false });
      assert.equal(s.suddenDeath!.exhausted, false, "a double miss never uses up a question by itself");
      s = host(s, { type: "sdNextQuestion" });
    }
    assert.equal(s.suddenDeath!.exhausted, true);
    assert.equal(s.winner, null);
    assert.equal(rejected(s, HOST, { type: "openBuzzers" }), "stage");
    assert.equal(publicView(s, presence).suddenDeath!.prompt, "");
    s = host(s, extra);
    assert.equal(s.suddenDeath!.exhausted, false);
    assert.equal(s.suddenDeath!.questionIndex, prepared);
    assert.equal(publicView(s, presence).suddenDeath!.prompt, "", "a new question stays hidden until it is read");
    s = host(s, { type: "showQuestion", visible: true });
    assert.equal(publicView(s, presence).suddenDeath!.prompt, "Name a colour.");
    s = host(s, { type: "openBuzzers" });
    s = buzz(s, "B");
    s = host(s, { type: "sdJudge", hit: true });
    assert.equal(s.winner, "B");
    assert.equal(s.teams.B.score, 40 * DEFAULT_RULES.suddenDeathMultiplier);
  });
});

describe("packs without the optional rounds", () => {
  const bare = (sd: boolean, fm: boolean): Pack => ({
    ...STARTER_PACK,
    suddenDeath: sd ? STARTER_PACK.suddenDeath : [],
    fastMoney: fm ? STARTER_PACK.fastMoney : [],
  });

  /** Plays all four rounds; `takers` decides who wins each face-off (every steal fails). */
  function playMain(pack: Pack, takers: TeamId[]) {
    let s = host(game(pack), { type: "start" });
    for (const t of takers) {
      s = winFaceoff(s, t);
      for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
      s = host(s, { type: "stealJudge", answerId: null });
      s = host(s, { type: "next" });
    }
    return s;
  }

  it("without Sudden Death questions, nobody wins on points: the moderator writes a tie-breaker", () => {
    let s = playMain(bare(false, true), ["A", "A", "B", "A"]);
    assert.ok(s.teams.A.score > s.teams.B.score);
    assert.equal(s.winner, null);
    assert.equal(s.stage, "suddenDeath");
    assert.equal(s.suddenDeath!.exhausted, true);
    s = host(s, { type: "sdAddQuestion", prompt: "Name a pet.", answer: { label: "Dog", points: 45, aliases: [] } });
    s = host(s, { type: "openBuzzers" });
    s = buzz(s, "B");
    s = host(s, { type: "sdJudge", hit: true });
    assert.equal(s.winner, "B");
    assert.equal(host(s, { type: "next" }).stage, "fmSetup");
  });

  it("without Fast Money, the game ends at the winner", () => {
    let w = host(game(bare(true, false)), { type: "start" });
    w = host(w, { type: "adjustScore", team: "B", delta: 290 });
    w = winFaceoff(w, "B");
    w = clearBoard(w);
    assert.equal(w.winner, "B");
    assert.equal(host(w, { type: "next" }).stage, "final");
  });
});

describe("face-off ties and moderator corrections", () => {
  /** Starter pack whose first board has answers 2 and 3 tied on count. */
  const tiedPack = (): Pack => {
    const p = structuredClone(STARTER_PACK);
    const q = p.main[0];
    const ranked = [...q.answers].sort((a, b) => b.points - a.points);
    ranked[2].points = ranked[1].points;
    return p;
  };
  const opened = (p: Pack) => host(host(game(p), { type: "start" }), { type: "openBuzzers" });

  it("with equal counts, the answer given first wins the face-off", () => {
    let s = buzz(opened(tiedPack()), "A");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 3) });
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 2) });
    assert.equal(s.round!.faceoffWinner, "A");
  });

  it("an answer tied with the top count wins immediately as the No. 1 answer", () => {
    const p = tiedPack();
    const ranked = [...p.main[0].answers].sort((a, b) => b.points - a.points);
    ranked[1].points = ranked[0].points;
    let s = buzz(opened(p), "B");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 2) });
    assert.equal(s.stage, "playOrPass");
    assert.equal(s.round!.faceoffWinner, "B");
  });

  it("the moderator can override the face-off result before play or pass", () => {
    let s = winFaceoff(host(game(), { type: "start" }), "A", "play");
    s = host(s, { type: "undo" }); // back to play or pass
    assert.equal(s.stage, "playOrPass");
    s = host(s, { type: "faceoffOverride", team: "B" });
    assert.equal(s.round!.faceoffWinner, "B");
    s = host(s, { type: "playOrPass", choice: "play" });
    assert.equal(s.round!.control, "B");
  });

  it("undo takes back strikes and reveals until the pot is awarded", () => {
    let s = winFaceoff(host(game(), { type: "start" }), "A");
    s = host(s, { type: "reveal", answerId: ans(s, 3) });
    for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
    assert.equal(s.stage, "steal");
    s = host(s, { type: "undo" });
    assert.equal(s.stage, "play");
    assert.equal(s.round!.strikes, 2);
    s = host(s, { type: "undo" });
    s = host(s, { type: "undo" });
    assert.equal(s.round!.strikes, 0);
    s = host(s, { type: "undo" });
    assert.ok(!s.round!.revealed.includes(ans(s, 3)));
    // Once the pot is awarded, rulings are final.
    s = clearBoard(s);
    assert.equal(s.stage, "roundResult");
    assert.equal(rejected(s, HOST, { type: "undo" }), "stage");
  });

  it("undo is not sent to players or the board", () => {
    let s = winFaceoff(host(game(), { type: "start" }), "A");
    s = host(s, { type: "strike" });
    assert.ok(!JSON.stringify(publicView(s, presence)).includes('"undo"'));
    assert.ok(!JSON.stringify(teamView(s, presence, "A")).includes('"undo"'));
  });
});

describe("Fast Money", () => {
  function toFastMoney() {
    let s = host(game(), { type: "start" });
    s = host(s, { type: "adjustScore", team: "A", delta: 290 });
    s = winFaceoff(s, "A");
    s = clearBoard(s);
    s = host(s, { type: "next" });
    return host(s, { type: "fmBegin", players: ["Ada", "Ben"], secondPlayerAway: true });
  }
  const fmAns = (s: GameState, q: number, rank: number) => s.pack.fastMoney[q].answers[rank - 1].id;

  it("uses 20 then 25 seconds and rejects answers after the deadline", () => {
    let s = toFastMoney();
    assert.equal(rejected(s, HOST, { type: "fmCapture", question: 0, text: "December" }), "clock");
    s = host(s, { type: "fmStartClock" }, 1000);
    assert.equal(s.fastMoney!.turns[0].deadline, 1000 + 20_000);
    assert.equal(rejected(s, HOST, { type: "fmCapture", question: 0, text: "December" }, 21_001), "expired");
    assert.equal(rejected(s, SYS, { type: "fmTimeout" }, 20_999), "clock");
    s = ok(s, SYS, { type: "fmTimeout" }, 21_000);
    assert.equal(s.stage, "fmJudge");
  });

  it("supports passing and revisiting, duplicates, and timeouts", () => {
    let s = toFastMoney();
    s = host(s, { type: "fmStartClock" }, 0);
    s = host(s, { type: "fmPass", question: 0 }, 100);
    assert.equal(s.fastMoney!.turns[0].current, 1);
    s = host(s, { type: "fmCapture", question: 1, text: "ketchup" }, 200);
    s = host(s, { type: "fmCapture", question: 2, text: "cake" }, 300);
    s = host(s, { type: "fmCapture", question: 3, text: "car" }, 400);
    s = host(s, { type: "fmCapture", question: 4, text: "library" }, 500);
    assert.equal(s.fastMoney!.turns[0].current, 0, "wraps back to the passed question");
    s = host(s, { type: "fmCapture", question: 0, text: "december" }, 600);
    assert.equal(s.stage, "fmJudge");
    // 46 + 33 + 48 + 51 + 57 = 235 would win alone; judge Library as no match.
    s = host(s, { type: "fmJudge", question: 4, judgement: "none" });
    s = host(s, { type: "fmConfirmJudging" });
    for (let i = 0; i < 10; i++) s = host(s, { type: "fmRevealNext" });
    assert.equal(publicView(s, presence).fastMoney!.totals[0], 178);
    assert.equal(rejected(s, HOST, { type: "fmStartSecond", secondPlayerBack: true }), "invalid");
    s = host(s, { type: "fmHideFirst" });
    assert.equal(publicView(s, presence).fastMoney!.rows[0][0].text, undefined, "player one answers hidden");
    s = host(s, { type: "fmStartSecond", secondPlayerBack: true });
    assert.equal(s.stage, "fmTurn");
    const live = publicView(s, presence).fastMoney!;
    assert.equal(live.totals[0], null, "player one's points stay off the board during player two's turn");
    assert.equal(live.combined, null);
    assert.ok(!JSON.stringify(live).includes("178"));

    s = host(s, { type: "fmStartClock" }, 10_000);
    assert.equal(s.fastMoney!.turns[1].deadline, 10_000 + 25_000);
    // Duplicate on Q1: the clock keeps running and nothing is recorded.
    s = host(s, { type: "fmCapture", question: 0, text: "December" }, 11_000);
    assert.equal(s.fastMoney!.turns[1].duplicateCues, 1);
    assert.equal(s.fastMoney!.turns[1].responses[0], null);
    assert.equal(s.fastMoney!.turns[1].status, "running");
    s = host(s, { type: "fmCapture", question: 0, text: "July" }, 12_000); // 18
    s = host(s, { type: "fmCapture", question: 1, text: "relish" }, 13_000); // 14
    s = ok(s, SYS, { type: "fmTimeout" }, 35_000);
    assert.equal(s.stage, "fmJudge");
    assert.equal(s.fastMoney!.turns[1].responses[2]!.points, 0, "unanswered prompts score zero");
    s = host(s, { type: "fmConfirmJudging" });
    while (s.stage === "fmReveal") s = host(s, { type: "fmRevealNext" });
    const fm = publicView(s, presence).fastMoney!;
    assert.equal(fm.combined, 178 + 18 + 14);
    assert.equal(fm.won, true);
    assert.equal(s.stage, "final");
  });

  function fastMoneyWithTotal(p1: string[], p2: string[], tweak: (p: Pack) => void) {
    const pack: Pack = structuredClone(STARTER_PACK);
    tweak(pack);
    let s = host(game(pack), { type: "start" });
    s = host(s, { type: "adjustScore", team: "B", delta: 300 });
    s = winFaceoff(s, "B");
    s = clearBoard(s);
    s = host(s, { type: "next" });
    s = host(s, { type: "fmBegin", players: ["Cy", "Di"], secondPlayerAway: true });
    const play = (answers: string[]) => {
      s = host(s, { type: "fmStartClock" }, 0);
      answers.forEach((t, i) => {
        if (t) s = host(s, { type: "fmCapture", question: i, text: t }, i + 1);
      });
      if (s.stage === "fmTurn") s = host(s, { type: "fmEndTurn" });
      s = host(s, { type: "fmConfirmJudging" });
    };
    play(p1);
    while (s.fastMoney!.turns[0].responses.some((r) => r!.revealStep < 2)) s = host(s, { type: "fmRevealNext" });
    s = host(s, { type: "fmHideFirst" });
    s = host(s, { type: "fmStartSecond", secondPlayerBack: true });
    play(p2);
    let crossedAt = -1;
    let step = 0;
    while (s.stage === "fmReveal") {
      s = host(s, { type: "fmRevealNext" });
      step++;
      if (crossedAt < 0 && s.fastMoney!.won) crossedAt = step;
    }
    return { s, crossedAt };
  }

  const tweak = (p: Pack) => {
    p.fastMoney[0].answers[0].points = 50; // December
    p.fastMoney[1].answers[0].points = 50; // Ketchup
    p.fastMoney[2].answers[0].points = 50; // Cake
    p.fastMoney[3].answers[0].points = 49; // Car
    p.fastMoney[4].answers[0].points = 1; // Library
  };

  it("wins at exactly 200 without multipliers and shows the win before the reveal ends", () => {
    const { s, crossedAt } = fastMoneyWithTotal(["December", "Ketchup"], ["", "", "Cake", "Car", "Library"], tweak);
    assert.equal(publicView(s, presence).fastMoney!.combined, 200);
    assert.equal(s.fastMoney!.won, true);
    assert.ok(crossedAt > 0 && crossedAt <= 10);
    assert.equal(s.teams.B.score, 300 + 100, "main-game score untouched by Fast Money");
  });

  it("199 does not win", () => {
    const { s } = fastMoneyWithTotal(["December", "Ketchup"], ["", "", "Cake", "Car", ""], tweak);
    assert.equal(publicView(s, presence).fastMoney!.combined, 199);
    assert.equal(s.fastMoney!.won, false);
    assert.equal(s.stage, "final");
  });

  it("player two still plays after player one reaches 200; the win shows in player two's reveal", () => {
    const pack: Pack = structuredClone(STARTER_PACK);
    for (const q of pack.fastMoney) q.answers[0].points = 40; // 5 × 40 = 200
    let s = host(game(pack), { type: "start" });
    s = host(s, { type: "adjustScore", team: "A", delta: 300 });
    s = winFaceoff(s, "A");
    s = clearBoard(s);
    s = host(s, { type: "next" });
    s = host(s, { type: "fmBegin", players: ["Ada", "Ben"], secondPlayerAway: true });
    s = host(s, { type: "fmStartClock" }, 0);
    ["December", "Ketchup", "Cake", "Car", "Library"].forEach((t, i) => {
      s = host(s, { type: "fmCapture", question: i, text: t }, i + 1);
    });
    s = host(s, { type: "fmConfirmJudging" });
    for (let i = 0; i < 10; i++) s = host(s, { type: "fmRevealNext" });
    assert.equal(DEFAULT_RULES.fastMoneyFirstPlayerCanWinAlone, false);
    assert.equal(s.stage, "fmReveal", "player two still gets a turn");
    assert.equal(s.fastMoney!.won, null);
    s = host(s, { type: "fmHideFirst" });
    s = host(s, { type: "fmStartSecond", secondPlayerBack: true });
    s = host(s, { type: "fmStartClock" }, 100);
    s = host(s, { type: "fmEndTurn" }, 101);
    s = host(s, { type: "fmConfirmJudging" });
    s = host(s, { type: "fmRevealNext" });
    assert.equal(s.fastMoney!.won, true);
    while (s.stage === "fmReveal") s = host(s, { type: "fmRevealNext" });
    assert.equal(s.stage, "final");
  });

  it("duplicate judgement only applies to player two and scores zero", () => {
    let s = toFastMoney();
    s = host(s, { type: "fmStartClock" }, 0);
    s = host(s, { type: "fmCapture", question: 0, text: "Christmas" }, 1);
    s = host(s, { type: "fmEndTurn" });
    assert.equal(rejected(s, HOST, { type: "fmJudge", question: 0, judgement: "duplicate" }), "invalid");
    s = host(s, { type: "fmJudge", question: 0, judgement: "match", answerId: fmAns(s, 0, 1) });
    s = host(s, { type: "fmConfirmJudging" });
    while (s.stage === "fmReveal" && s.fastMoney!.turns[0].responses.some((r) => r!.revealStep < 2)) s = host(s, { type: "fmRevealNext" });
    s = host(s, { type: "fmHideFirst" });
    s = host(s, { type: "fmStartSecond", secondPlayerBack: true });
    s = host(s, { type: "fmStartClock" }, 0);
    s = host(s, { type: "fmCapture", question: 0, text: "Xmas" }, 1);
    s = host(s, { type: "fmEndTurn" });
    s = host(s, { type: "fmJudge", question: 0, judgement: "duplicate" });
    assert.equal(s.fastMoney!.turns[1].responses[0]!.points, 0);
  });
});

describe("views", () => {
  it("never leaks unrevealed answers or future questions to public clients", () => {
    let s = host(game(), { type: "start" });
    s = host(s, { type: "openBuzzers" });
    s = buzz(s, "A");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 3) });
    const json = JSON.stringify(publicView(s, presence));
    const q = s.pack.main[0];
    assert.ok(json.includes(q.answers[2].label));
    for (const a of q.answers.filter((_, i) => i !== 2)) assert.ok(!json.includes(a.label), `leaked ${a.label}`);
    for (const fq of [...s.pack.main.slice(1), ...s.pack.fastMoney, ...s.pack.suddenDeath]) {
      assert.ok(!json.includes(fq.prompt), `leaked future prompt ${fq.prompt}`);
    }
    const tv = JSON.stringify(teamView(s, presence, "B"));
    assert.ok(!tv.includes(q.answers[0].label));
    assert.ok(!tv.includes("points\":31"));
  });

  it("hides Fast Money responses until they are revealed", () => {
    let s = host(game(), { type: "start" });
    s = host(s, { type: "adjustScore", team: "A", delta: 300 });
    s = winFaceoff(s, "A");
    s = clearBoard(s);
    s = host(s, { type: "next" });
    s = host(s, { type: "fmBegin", players: ["Ada", "Ben"], secondPlayerAway: true });
    s = host(s, { type: "fmStartClock" }, 0);
    s = host(s, { type: "fmCapture", question: 0, text: "Secret Answer" }, 1);
    assert.ok(!JSON.stringify(publicView(s, presence)).includes("Secret Answer"));
    s = host(s, { type: "fmEndTurn" });
    s = host(s, { type: "fmJudge", question: 0, judgement: "none" });
    s = host(s, { type: "fmConfirmJudging" });
    assert.ok(!JSON.stringify(publicView(s, presence)).includes("Secret Answer"));
    s = host(s, { type: "fmRevealNext" });
    assert.ok(JSON.stringify(publicView(s, presence)).includes("Secret Answer"));
  });
});

describe("teams name themselves", () => {
  const fresh = () => createGame({ roomId: "r", code: "C", pack: STARTER_PACK, now: 0 });

  it("starts with open, unnamed slots and names them on claim", () => {
    let s = fresh();
    assert.equal(s.teams.A.named, false);
    assert.equal(rejected(s, SYS, { type: "claimTeam", team: "A" }), "name", "a new team must give a name");
    s = ok(s, SYS, { type: "claimTeam", team: "A", name: "  The   Lions " });
    assert.equal(s.teams.A.name, "The Lions");
    assert.equal(s.teams.A.named, true);
  });

  it("rejects blank, too-long, and duplicate names", () => {
    let s = fresh();
    assert.equal(rejected(s, SYS, { type: "claimTeam", team: "A", name: "   " }), "name");
    assert.equal(rejected(s, SYS, { type: "claimTeam", team: "A", name: "x".repeat(31) }), "name");
    s = ok(s, SYS, { type: "claimTeam", team: "A", name: "Lions" });
    assert.equal(rejected(s, SYS, { type: "claimTeam", team: "B", name: "LIONS" }), "name");
  });

  it("a released team keeps its name mid-game; the new phone rejoins it", () => {
    let s = fresh();
    s = ok(s, SYS, { type: "claimTeam", team: "A", name: "Lions" });
    s = ok(s, SYS, { type: "claimTeam", team: "B", name: "Tigers" });
    s = host(s, { type: "start" });
    s = ok(s, SYS, { type: "releaseTeam", team: "A" });
    assert.equal(rejected(s, SYS, { type: "claimTeam", team: "A", name: "Impostors" }), "rejoin");
    s = ok(s, SYS, { type: "claimTeam", team: "A" });
    assert.equal(s.teams.A.name, "Lions");
  });

  it("the moderator can rename a team", () => {
    let s = fresh();
    s = ok(s, SYS, { type: "claimTeam", team: "A", name: "Lioms" });
    s = host(s, { type: "renameTeam", team: "A", name: "Lions" });
    assert.equal(s.teams.A.name, "Lions");
    assert.equal(rejected(s, team("A"), { type: "renameTeam", team: "A", name: "Hacked" }), "forbidden");
  });
});

describe("ending the game early", () => {
  it("moves to final mid-round, keeps scores, and flags the views", () => {
    let s = host(game(), { type: "start" });
    s = winFaceoff(s, "A");
    s = host(s, { type: "adjustScore", team: "B", delta: 40 });
    s = host(s, { type: "endGame" });
    assert.equal(s.stage, "final");
    assert.equal(s.endedEarly, true);
    assert.equal(s.winner, null);
    assert.equal(s.teams.B.score, 40);
    assert.equal(publicView(s, presence).endedEarly, true);
    assert.equal(rejected(s, HOST, { type: "strike" }), "stage");
    assert.equal(rejected(s, HOST, { type: "endGame" }), "stage");
  });

  it("stops a running Fast Money clock so no timeout fires", () => {
    let s = host(game(), { type: "start" });
    s = host(s, { type: "adjustScore", team: "A", delta: 290 });
    s = winFaceoff(s, "A");
    s = clearBoard(s);
    s = host(s, { type: "next" });
    s = host(s, { type: "fmBegin", players: ["Ada", "Ben"], secondPlayerAway: true });
    s = host(s, { type: "fmStartClock" }, 0);
    s = host(s, { type: "endGame" }, 5_000);
    assert.equal(s.fastMoney!.turns[0].deadline, null);
    assert.equal(s.fastMoney!.won, null);
    assert.equal(s.winner, "A");
    assert.equal(rejected(s, SYS, { type: "fmTimeout" }, 30_000), "stage");
  });

  it("only the moderator can end the game", () => {
    const s = host(game(), { type: "start" });
    assert.equal(rejected(s, team("A"), { type: "endGame" }), "forbidden");
  });
});

describe("question reveal", () => {
  it("keeps the face-off question off the TV until the moderator shows it", () => {
    let s = host(game(), { type: "start" });
    const prompt = s.pack.main[0].prompt;
    assert.equal(publicView(s, presence).round!.prompt, "");
    assert.equal(publicView(s, presence).round!.promptShown, false);
    s = host(s, { type: "showQuestion", visible: true });
    assert.equal(publicView(s, presence).round!.prompt, prompt);
    s = host(s, { type: "showQuestion", visible: false });
    assert.equal(publicView(s, presence).round!.prompt, "");
  });

  it("phones never get the question during a face-off, then follow the board", () => {
    let s = host(game(), { type: "start" });
    const prompt = s.pack.main[0].prompt;
    s = host(s, { type: "showQuestion", visible: true });
    s = host(s, { type: "openBuzzers" });
    assert.ok(!JSON.stringify(teamView(s, presence, "A")).includes(prompt));
    s = buzz(s, "A");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 1) });
    assert.equal(s.stage, "playOrPass");
    assert.equal(teamView(s, presence, "A").round!.prompt, prompt);
  });

  it("shows the question once the face-off is over, even if it was never shown", () => {
    let s = host(game(), { type: "start" });
    s = host(s, { type: "openBuzzers" });
    s = buzz(s, "B");
    s = host(s, { type: "faceoffJudge", answerId: ans(s, 1) });
    assert.equal(publicView(s, presence).round!.prompt, s.pack.main[0].prompt);
  });

  it("each new round starts hidden again", () => {
    let s = host(game(), { type: "start" });
    s = host(s, { type: "showQuestion", visible: true });
    s = winFaceoff(s, "A");
    s = clearBoard(s);
    s = host(s, { type: "next" });
    assert.equal(s.round!.index, 1);
    assert.equal(publicView(s, presence).round!.prompt, "");
  });

  it("is only for face-offs", () => {
    let s = host(game(), { type: "start" });
    s = winFaceoff(s, "A");
    assert.equal(rejected(s, HOST, { type: "showQuestion", visible: true }), "stage");
  });
});

describe("answer clock", () => {
  it("the moderator starts and resets it; the TV gets the deadline", () => {
    let s = host(game(), { type: "start" });
    s = host(s, { type: "clockStart", seconds: 10 }, 1000);
    assert.deepEqual(publicView(s, presence).clock, { seconds: 10, deadline: 11000, expired: false });
    s = host(s, { type: "clockReset" });
    assert.deepEqual(s.clock, { seconds: 10, deadline: null, expired: false });
  });

  it("times out only after the deadline, then shows Time! until reset", () => {
    let s = host(game(), { type: "start" });
    s = host(s, { type: "clockStart", seconds: 5 }, 0);
    assert.equal(rejected(s, SYS, { type: "clockTimeout" }, 4000), "clock");
    assert.equal(rejected(s, HOST, { type: "clockTimeout" } as Command, 6000), "forbidden");
    s = ok(s, SYS, { type: "clockTimeout" }, 5000);
    assert.equal(s.clock!.expired, true);
    assert.equal(s.cue!.kind, "timeout");
    assert.equal(s.stage, "faceoff", "time running out never rules on its own");
    s = host(s, { type: "clockReset" });
    assert.equal(s.clock!.expired, false);
  });

  it("stops when the moderator rules or the stage changes", () => {
    let s = host(game(), { type: "start" });
    s = winFaceoff(s, "A");
    s = host(s, { type: "clockStart", seconds: 5 });
    s = host(s, { type: "strike" });
    assert.equal(s.clock!.deadline, null);
    s = host(s, { type: "clockStart", seconds: 5 });
    s = host(s, { type: "reveal", answerId: ans(s, 2) });
    assert.equal(s.clock!.deadline, null);
    s = host(s, { type: "clockStart", seconds: 5 });
    s = host(s, { type: "strike" });
    s = host(s, { type: "clockStart", seconds: 5 });
    s = host(s, { type: "strike" });
    assert.equal(s.stage, "steal");
    assert.equal(s.clock!.deadline, null);
    assert.equal(s.clock!.seconds, 5, "keeps the chosen length");
  });

  it("is not available in the lobby or Fast Money", () => {
    assert.equal(rejected(game(), HOST, { type: "clockStart", seconds: 10 }), "stage");
  });
});

describe("playing on after the target (Party rules)", () => {
  /** A reaches 300 after round 3 (100 + 100×2), with two rounds left. */
  function atTarget() {
    let s = host(game(STARTER_PACK, PARTY), { type: "start" });
    s = host(s, { type: "adjustScore", team: "A", delta: 100 });
    s = winFaceoff(s, "A");
    s = clearBoard(s);
    assert.equal(s.teams.A.score, 200);
    assert.equal(s.winner, null);
    s = host(s, { type: "next" }, 0);
    s = winFaceoff(s, "A");
    s = clearBoard(s);
    assert.equal(s.teams.A.score, 300);
    return s;
  }

  it("reaching the target offers a choice instead of ending the game", () => {
    const s = atTarget();
    assert.equal(s.stage, "roundResult");
    assert.equal(s.winner, "A");
    assert.equal(s.cue!.kind, "win");
    assert.equal(host(s, { type: "next" }).stage, "fmSetup", "the moderator can still end the main game here");
  });

  it("play on starts the next round and clears the provisional winner", () => {
    const s = host(atTarget(), { type: "playOn" });
    assert.equal(s.stage, "faceoff");
    assert.equal(s.round!.index, 2);
    assert.equal(s.round!.multiplier, 2);
    assert.equal(s.winner, null);
  });

  it("the leader at or over the target after the last round wins, even if the other team reached it first", () => {
    let s = host(atTarget(), { type: "playOn" });
    // B takes rounds 3, 4 and 5 on the full board: 100×2 + 100×2 + 100×3 = 700.
    for (let i = 0; i < 3; i++) {
      s = winFaceoff(s, "B");
      s = clearBoard(s);
      if (s.round!.index < 4) s = host(s, { type: "playOn" });
    }
    assert.equal(s.teams.B.score, 700);
    assert.equal(s.winner, "B");
    assert.equal(rejected(s, HOST, { type: "playOn" }), "stage", "no round left to play");
    assert.equal(host(s, { type: "next" }).stage, "fmSetup");
  });

  it("a tie at the top is not a win on points", () => {
    let s = host(atTarget(), { type: "playOn" });
    s = host(s, { type: "adjustScore", team: "B", delta: 300 });
    s = winFaceoff(s, "A");
    for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
    s = host(s, { type: "stealJudge", answerId: null });
    s = host(s, { type: "adjustScore", team: "B", delta: s.teams.A.score - s.teams.B.score });
    assert.equal(s.teams.A.score, s.teams.B.score);
    assert.equal(s.winner, null, "tied at the top: nobody has won on points");
  });

  it("play on needs someone at the target", () => {
    let s = host(game(), { type: "start" });
    s = winFaceoff(s, "A");
    s = clearBoard(s);
    assert.equal(rejected(s, HOST, { type: "playOn" }), "stage");
  });
});

describe("custom game rules", () => {
  it("a game without rules plays by the defaults (older saves)", () => {
    const s = host(game(), { type: "start" });
    delete s.rules;
    assert.equal(publicView(s, presence).rules, DEFAULT_RULES);
    assert.equal(publicView(s, presence).target, DEFAULT_RULES.target);
  });

  it("round count and multipliers come from the game's rules", () => {
    let s = host(game(STARTER_PACK, { ...DEFAULT_RULES, multipliers: [2, 4] }), { type: "start" });
    assert.equal(s.round!.multiplier, 2);
    assert.equal(publicView(s, presence).rounds, 2);
    s = winFaceoff(s, "A");
    for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
    s = host(s, { type: "stealJudge", answerId: null });
    s = host(s, { type: "next" });
    assert.equal(s.round!.multiplier, 4);
    s = winFaceoff(s, "B");
    for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
    s = host(s, { type: "stealJudge", answerId: null });
    s = host(s, { type: "next" });
    assert.equal(s.stage, "suddenDeath", "two rounds, then Sudden Death");
  });

  it("a custom target ends the main game there", () => {
    let s = host(game(STARTER_PACK, { ...DEFAULT_RULES, target: 100 }), { type: "start" });
    s = winFaceoff(s, "A");
    s = clearBoard(s);
    assert.equal(s.winner, "A");
    assert.equal(rejected(s, HOST, { type: "playOn" }), "stage", "play on is off by default");
  });

  it("steal points can count toward the pot", () => {
    let s = host(game(STARTER_PACK, { ...DEFAULT_RULES, stealAnswerAddsToPot: true }), { type: "start" });
    s = winFaceoff(s, "A");
    for (let i = 0; i < 3; i++) s = host(s, { type: "strike" });
    s = host(s, { type: "stealJudge", answerId: ans(s, 2) });
    assert.equal(s.round!.awardedPoints, 31 + 22);
  });

  it("Fast Money uses the game's clock lengths and target", () => {
    let s = host(game(STARTER_PACK, { ...DEFAULT_RULES, fastMoneySeconds: [30, 40], fastMoneyTarget: 150 }), { type: "start" });
    s = host(s, { type: "adjustScore", team: "A", delta: 300 });
    s = winFaceoff(s, "A");
    s = clearBoard(s);
    s = host(s, { type: "next" });
    s = host(s, { type: "fmBegin", players: ["Ada", "Ben"], secondPlayerAway: true });
    s = host(s, { type: "fmStartClock" }, 1000);
    assert.equal(s.fastMoney!.turns[0].deadline, 31000);
    assert.equal(publicView(s, presence).fastMoney!.fmTarget, 150);
  });

  it("the moderator can change rules in the lobby, not after the start", () => {
    let s = game();
    s = host(s, { type: "setRules", rules: PARTY });
    assert.deepEqual(s.rules, PARTY);
    assert.equal(rejected(s, HOST, { type: "setRules", rules: { ...PARTY, multipliers: [1, 1, 1, 1, 1, 1] } }), "rules", "the pack has only 5 main questions");
    s = host(s, { type: "start" });
    assert.equal(rejected(s, HOST, { type: "setRules", rules: DEFAULT_RULES }), "stage");
  });

  it("parses partial rules over the defaults and rejects bad values", async () => {
    const { parseRules, packFitsRules } = await import("./rules.ts");
    const r = parseRules({ target: 250 });
    assert.ok("rules" in r && r.rules.target === 250 && r.rules.multipliers.length === 4);
    assert.ok("error" in parseRules({ multipliers: [] }));
    assert.ok("error" in parseRules({ fastMoneySeconds: [20] }));
    assert.equal(packFitsRules(4, DEFAULT_RULES), null);
    assert.match(packFitsRules(3, DEFAULT_RULES)!, /need 4/);
  });
});
