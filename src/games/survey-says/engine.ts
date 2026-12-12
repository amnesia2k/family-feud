// The rules engine: a pure function from (state, actor, command, time) to a
// new state or a rejection. No I/O, no randomness, no clocks of its own, so
// every transition is reproducible in tests and after a server restart.

import { isAvatarId } from "../../platform/avatars.ts";
import { matchAnswer, normalizeAnswer, snapshotPack } from "./pack.ts";
import type { Actor, Command } from "./protocol.ts";
import { DEFAULT_RULES, RULES, type GameRules, packFitsRules, potValue } from "./rules.ts";
import type {
  CueKind,
  FaceoffState,
  FmResponse,
  FmTurn,
  GameState,
  Pack,
  Question,
  RoundState,
  Stage,
  TeamId,
} from "./types.ts";
import { faceoffAnswering, otherTeam } from "./types.ts";
import { deadlineIn, hasExpired } from "../../platform/deadline.ts";

export type EngineResult = { ok: true; state: GameState } | { ok: false; error: string; code: string };

class Reject extends Error {
  code: string;
  constructor(message: string, code = "invalid") {
    super(message);
    this.code = code;
  }
}

function fail(message: string, code?: string): never {
  throw new Reject(message, code);
}

export function createGame(opts: {
  roomId: string;
  code: string;
  pack: Pack;
  /** Omit to let teams name themselves when they join. */
  teamNames?: [string, string];
  prize?: string;
  /** Omit for the default (TV) rules. */
  rules?: GameRules;
  now: number;
}): GameState {
  const named = !!opts.teamNames;
  const names = opts.teamNames ?? ["Team 1", "Team 2"];
  return {
    roomId: opts.roomId,
    code: opts.code,
    stage: "lobby",
    stageId: 1,
    revision: 1,
    teams: {
      A: { id: "A", name: names[0], score: 0, claimed: false, named },
      B: { id: "B", name: names[1], score: 0, claimed: false, named },
    },
    pack: snapshotPack(opts.pack),
    rules: structuredClone(opts.rules ?? DEFAULT_RULES),
    prize: opts.prize ?? "",
    round: null,
    suddenDeath: null,
    fastMoney: null,
    winner: null,
    history: [],
    cue: null,
    log: ["Room created."],
    createdAt: opts.now,
  };
}

// ---------- helpers ----------

/** This game's rules (older saves without them play by the defaults). */
export function gameRules(s: GameState): GameRules {
  return s.rules ?? DEFAULT_RULES;
}

function setStage(s: GameState, stage: Stage) {
  s.stage = stage;
  s.stageId += 1;
  stopClock(s);
}

/** Stages where the moderator's answer clock can run. */
const CLOCK_STAGES: Stage[] = ["faceoff", "playOrPass", "play", "steal", "suddenDeath"];

/** Stops and clears the answer clock (stage changes and rulings). Keeps the chosen length. */
function stopClock(s: GameState) {
  if (s.clock) s.clock = { ...s.clock, deadline: null, expired: false };
}

/** True when the question may show on the board: always after the face-off. */
export function promptVisible(s: GameState): boolean {
  if (s.stage === "faceoff") return s.round?.promptShown !== false;
  if (s.stage === "suddenDeath") return s.suddenDeath?.promptShown !== false || !!s.suddenDeath?.winner;
  return true;
}

const MAX_UNDO = 30;
const UNDO_STAGES: Stage[] = ["faceoff", "playOrPass", "play", "steal"];

/** Saves the round before a ruling so the moderator can undo it before the pot is awarded. */
function checkpoint(s: GameState, label: string) {
  if (!s.round || !UNDO_STAGES.includes(s.stage)) return;
  const stack = (s.undo ??= []);
  stack.push({ label, stage: s.stage, round: structuredClone(s.round) });
  if (stack.length > MAX_UNDO) stack.shift();
}

function cue(s: GameState, kind: CueKind, extra: { team?: TeamId; count?: number } = {}) {
  s.cue = { id: s.revision + 1, kind, ...extra };
}

function log(s: GameState, line: string) {
  s.log.push(line);
  if (s.log.length > 40) s.log.splice(0, s.log.length - 40);
}

function newFaceoff(s: GameState, resets = 0): FaceoffState {
  return { windowId: `w${s.revision + 1}`, open: false, buzzed: null, first: null, second: null, turn: null, resets };
}

export function currentQuestion(s: GameState): Question | null {
  if (s.round && ["faceoff", "playOrPass", "play", "steal", "roundResult"].includes(s.stage)) {
    return s.pack.main[s.round.index] ?? null;
  }
  if (s.stage === "suddenDeath" && s.suddenDeath) return s.pack.suddenDeath[s.suddenDeath.questionIndex] ?? null;
  return null;
}

function roundQuestion(s: GameState, r: RoundState): Question {
  return s.pack.main[r.index];
}

function activeFaceoff(s: GameState): FaceoffState {
  if (s.stage === "faceoff" && s.round) return s.round.faceoff;
  if (s.stage === "suddenDeath" && s.suddenDeath && !s.suddenDeath.winner && !s.suddenDeath.exhausted) {
    return s.suddenDeath.faceoff;
  }
  return fail("There is no face-off in progress.", "stage");
}

/** True while a main-game face-off is going down the line after a double miss. */
function goingDownLine(s: GameState, fo: FaceoffState): boolean {
  return gameRules(s).faceoffAlternateOnDoubleMiss && fo.resets > 0 && fo.buzzed !== null;
}

function requireStage(s: GameState, ...stages: Stage[]) {
  if (!stages.includes(s.stage)) fail(`Not allowed during ${s.stage}.`, "stage");
}

function beginRound(s: GameState, index: number) {
  const q = s.pack.main[index];
  s.undo = [];
  s.round = {
    index,
    questionId: q.id,
    multiplier: gameRules(s).multipliers[index] ?? 1,
    revealed: [],
    scored: [],
    strikes: 0,
    faceoff: newFaceoff(s),
    faceoffWinner: null,
    control: null,
    steal: null,
    awardedTo: null,
    awardedPoints: 0,
    promptShown: false,
  };
  setStage(s, "faceoff");
  log(s, `Round ${index + 1} (${s.round.multiplier}×) begins.`);
}

function revealAnswer(s: GameState, r: RoundState, answerId: string, score: boolean) {
  if (!r.revealed.includes(answerId)) r.revealed.push(answerId);
  if (score && !r.scored.includes(answerId)) r.scored.push(answerId);
}

function requireFreshAnswer(q: Question, r: RoundState, answerId: string) {
  if (!q.answers.some((a) => a.id === answerId)) fail("That answer is not on this board.");
  if (r.revealed.includes(answerId)) fail("That answer is already revealed and cannot score again. Judge it as a miss.", "revealed");
}

export function roundBasePoints(s: GameState, r: RoundState): number {
  const q = roundQuestion(s, r);
  return r.scored.reduce((sum, id) => sum + (q.answers.find((a) => a.id === id)?.points ?? 0), 0);
}

export function roundPot(s: GameState, r: RoundState): number {
  return potValue(roundBasePoints(s, r), r.multiplier);
}

function award(s: GameState, r: RoundState, team: TeamId) {
  if (r.awardedTo) fail("This round's pot was already awarded.", "awarded");
  s.undo = [];
  const points = roundPot(s, r);
  r.awardedTo = team;
  r.awardedPoints = points;
  s.teams[team].score += points;
  s.history.push({ label: `Round ${r.index + 1} (${r.multiplier}×)`, awardedTo: team, points });
  log(s, `${s.teams[team].name} win the pot: ${points}.`);
  setStage(s, "roundResult");
  const before = s.winner;
  s.winner = targetLeader(s);
  if (s.winner && s.winner !== before) {
    log(s, `${s.teams[s.winner].name} reach ${gameRules(s).target}!`);
    cue(s, "win", { team: s.winner });
  } else {
    cue(s, "award", { team });
  }
}

/**
 * The team that has won the main game on points: at or over the target and
 * strictly ahead. Null while nobody is there, or when both teams are tied
 * at the top (that goes to Sudden Death after the last round).
 */
function targetLeader(s: GameState): TeamId | null {
  const { A, B } = s.teams;
  if (A.score === B.score) return null;
  const lead: TeamId = A.score > B.score ? "A" : "B";
  return s.teams[lead].score >= gameRules(s).target ? lead : null;
}

/** Main rounds in this game: the rules' round count, or fewer if the pack is short. */
export function roundCount(s: GameState): number {
  return Math.min(gameRules(s).multipliers.length, s.pack.main.length);
}

/**
 * After the last main round with nobody at the target: always Sudden Death,
 * whoever is ahead. A pack without Sudden Death questions pauses until the
 * moderator writes one (see sdAddQuestion).
 */
function endMainGame(s: GameState) {
  startSuddenDeath(s);
  if (s.pack.suddenDeath.length === 0) {
    s.suddenDeath!.exhausted = true;
    log(s, "This pack has no Sudden Death questions. The moderator writes one to continue.");
  }
}

/** Fast Money when the pack has it; otherwise the game is over. */
function afterWinner(s: GameState) {
  setStage(s, s.pack.fastMoney.length > 0 ? "fmSetup" : "final");
}

function startSuddenDeath(s: GameState) {
  s.suddenDeath = {
    questionIndex: 0,
    faceoff: newFaceoff(s),
    topRevealed: false,
    winner: null,
    awardedPoints: 0,
    exhausted: false,
    promptShown: false,
  };
  setStage(s, "suddenDeath");
  log(s, "Nobody reached the target. Sudden Death!");
}

function newTurn(player: string): FmTurn {
  const n = RULES.fastMoneyQuestions;
  return {
    player,
    status: "ready",
    deadline: null,
    current: 0,
    responses: Array.from({ length: n }, () => null),
    passed: Array.from({ length: n }, () => false),
    duplicateCues: 0,
  };
}

function nextOpen(turn: FmTurn, from: number): number | null {
  const n = turn.responses.length;
  for (let step = 1; step <= n; step++) {
    const i = (from + step) % n;
    if (turn.responses[i] === null) return i;
  }
  return null;
}

function endTurn(s: GameState, turn: FmTurn) {
  turn.status = "done";
  turn.deadline = null;
  const fm = s.fastMoney!;
  turn.responses = turn.responses.map((r, qi) => {
    if (r === null) return { text: "", answerId: null, judgement: "none", points: 0, revealStep: 0 } satisfies FmResponse;
    const q = s.pack.fastMoney[qi];
    const points = r.answerId ? (q.answers.find((a) => a.id === r.answerId)?.points ?? 0) : 0;
    return { ...r, points: r.judgement === "match" ? points : 0 };
  });
  setStage(s, "fmJudge");
  log(s, `${fm.players[fm.turn]}'s turn ended.`);
}

export function fmTurnTotal(turn: FmTurn, revealedOnly = false): number {
  return turn.responses.reduce((sum, r) => sum + (r && (!revealedOnly || r.revealStep === 2) ? r.points : 0), 0);
}

function fmActiveTurn(s: GameState): FmTurn {
  const fm = s.fastMoney ?? fail("Fast Money has not started.", "stage");
  return fm.turns[fm.turn];
}

function fmRevealComplete(turn: FmTurn) {
  return turn.responses.every((r) => r !== null && r.revealStep === 2);
}

// ---------- main entry ----------

export function applyCommand(
  prev: GameState,
  actor: Actor,
  cmd: Command,
  now: number,
  seenStageId?: number,
): EngineResult {
  const s: GameState = structuredClone(prev);
  try {
    if (actor.role === "host" && seenStageId !== undefined && seenStageId !== s.stageId) {
      fail("The game moved on before this action arrived. Refresh the controls and try again.", "stale");
    }
    authorize(actor, cmd);
    handle(s, actor, cmd, now);
    s.revision += 1;
    return { ok: true, state: s };
  } catch (e) {
    if (e instanceof Reject) return { ok: false, error: e.message, code: e.code };
    throw e;
  }
}

function authorize(actor: Actor, cmd: Command) {
  const system = ["claimTeam", "setAvatar", "releaseTeam", "fmTimeout", "clockTimeout"];
  if (cmd.type === "buzz") {
    if (actor.role !== "team") fail("Only team phones can buzz.", "forbidden");
  } else if (system.includes(cmd.type)) {
    if (actor.role !== "system") fail("Not allowed.", "forbidden");
  } else if (actor.role !== "host") {
    fail("Only the moderator can do that.", "forbidden");
  }
}

function handle(s: GameState, actor: Actor, cmd: Command, now: number) {
  switch (cmd.type) {
    // ----- sessions -----
    case "claimTeam": {
      const slot = s.teams[cmd.team];
      if (slot.claimed) fail("That team slot is already taken.", "taken");
      const isNamed = slot.named !== false;
      if (cmd.name !== undefined) {
        // A new team naming itself. Mid-game, a released team keeps its name and score.
        if (isNamed && s.stage !== "lobby") fail(`That slot belongs to ${slot.name}. Rejoin as ${slot.name}.`, "rejoin");
        slot.name = validTeamName(s, cmd.team, cmd.name);
        slot.named = true;
      } else if (!isNamed) {
        fail("Enter your team name to join.", "name");
      }
      if (cmd.avatar !== undefined) slot.avatar = validAvatar(s, cmd.team, cmd.avatar);
      slot.claimed = true;
      log(s, `${slot.name} joined.`);
      return;
    }
    case "setAvatar": {
      s.teams[cmd.team].avatar = validAvatar(s, cmd.team, cmd.avatar);
      return;
    }
    case "renameTeam": {
      const old = s.teams[cmd.team].name;
      s.teams[cmd.team].name = validTeamName(s, cmd.team, cmd.name);
      s.teams[cmd.team].named = true;
      log(s, `Moderator renamed ${old} to ${s.teams[cmd.team].name}.`);
      return;
    }
    case "releaseTeam": {
      s.teams[cmd.team].claimed = false;
      log(s, `${s.teams[cmd.team].name} slot released.`);
      return;
    }

    // ----- main game -----
    case "setRules": {
      requireStage(s, "lobby");
      const misfit = packFitsRules(s.pack.main.length, cmd.rules);
      if (misfit) fail(misfit, "rules");
      s.rules = structuredClone(cmd.rules);
      s.clock = { seconds: cmd.rules.answerClockSeconds, deadline: null, expired: false };
      log(s, "Moderator updated the game rules.");
      return;
    }
    case "start": {
      requireStage(s, "lobby");
      if (!s.teams.A.claimed || !s.teams.B.claimed) fail("Both teams need to join before the game starts.", "teams");
      beginRound(s, 0);
      return;
    }
    case "openBuzzers": {
      const fo = activeFaceoff(s);
      if (fo.first) fail("A face-off answer was already judged. Finish this face-off first.", "faceoff");
      if (s.stage === "faceoff" && goingDownLine(s, fo)) fail("The face-off is going down the line. Keep judging answers.", "faceoff");
      const fresh = newFaceoff(s, fo.resets);
      fresh.open = true;
      if (s.stage === "faceoff") s.round!.faceoff = fresh;
      else s.suddenDeath!.faceoff = fresh;
      log(s, "Buzzers open.");
      return;
    }
    case "showQuestion": {
      requireStage(s, "faceoff", "suddenDeath");
      if (s.stage === "faceoff") s.round!.promptShown = cmd.visible;
      else {
        const sd = s.suddenDeath!;
        if (sd.winner || sd.exhausted) fail("There is no Sudden Death question to show.", "stage");
        sd.promptShown = cmd.visible;
      }
      log(s, cmd.visible ? "Question shown on the board." : "Question hidden from the board.");
      return;
    }
    case "clockStart": {
      requireStage(s, ...CLOCK_STAGES);
      if (s.stage === "suddenDeath" && s.suddenDeath?.winner) fail("Sudden Death is already won.", "stage");
      s.clock = { seconds: cmd.seconds, deadline: deadlineIn(now, cmd.seconds), expired: false };
      return;
    }
    case "clockReset": {
      s.clock = { seconds: s.clock?.seconds ?? gameRules(s).answerClockSeconds, deadline: null, expired: false };
      return;
    }
    case "clockTimeout": {
      const c = s.clock;
      if (!c || !hasExpired(c.deadline, now)) fail("The clock has not expired.", "clock");
      s.clock = { ...c, deadline: null, expired: true };
      cue(s, "timeout");
      log(s, "Time is up.");
      return;
    }
    case "buzz": {
      if (actor.role !== "team") return;
      const fo = s.stage === "faceoff" || s.stage === "suddenDeath" ? safeFaceoff(s) : null;
      if (!fo || fo.windowId !== cmd.windowId) fail("That buzzer window has closed.", "stale");
      if (!fo.open) fail(fo.buzzed ? "Another team buzzed first." : "Buzzers are not open yet.", "locked");
      fo.open = false;
      fo.buzzed = actor.team;
      fo.turn = actor.team;
      cue(s, "buzz", { team: actor.team });
      log(s, `${s.teams[actor.team].name} buzzed in.`);
      return;
    }
    case "forceBuzz": {
      const fo = activeFaceoff(s);
      if (fo.buzzed) fail("A team already has the buzz.", "locked");
      fo.open = false;
      fo.buzzed = cmd.team;
      fo.turn = cmd.team;
      cue(s, "buzz", { team: cmd.team });
      log(s, `Moderator gave the buzz to ${s.teams[cmd.team].name}.`);
      return;
    }
    case "faceoffJudge": {
      requireStage(s, "faceoff");
      const r = s.round!;
      const q = roundQuestion(s, r);
      const fo = r.faceoff;
      if (!fo.buzzed) fail("Nobody has buzzed in yet.", "faceoff");
      if (cmd.answerId) requireFreshAnswer(q, r, cmd.answerId);
      const team = faceoffAnswering(fo) ?? fail("Both face-off answers are already judged.", "faceoff");
      checkpoint(s, `face-off answer from ${s.teams[team].name}`);
      stopClock(s);
      const attempt = { team, answerId: cmd.answerId };
      if (cmd.answerId) {
        revealAnswer(s, r, cmd.answerId, true);
        cue(s, "reveal");
      } else {
        cue(s, "strike", { count: 1 });
      }
      const rank = (id: string | null) => (id ? q.answers.findIndex((a) => a.id === id) : Infinity);
      const count = (id: string | null) => (id ? (q.answers.find((a) => a.id === id)?.points ?? -1) : -1);
      // Answers are stored in rank order, so answers[0] holds the top count.
      const isTop = (id: string | null) => (RULES.faceoffTieGoesToFirstAnswer ? !!id && count(id) === q.answers[0].points : rank(id) === 0);

      const opponent = s.teams[otherTeam(team)].name;
      if (!fo.first) {
        fo.turn = otherTeam(team);
        if (!cmd.answerId && goingDownLine(s, fo)) {
          // Down the line, a miss just passes the turn to the other side.
          log(s, `${s.teams[team].name}: miss. Next player from ${opponent} answers.`);
          return;
        }
        if (cmd.answerId && goingDownLine(s, fo) && RULES.faceoffDownLineFirstAnswerWins) {
          fo.first = attempt;
          fo.turn = null;
          return faceoffWon(s, r, team, isTop(cmd.answerId) ? "found the No. 1 answer" : "found an answer on the board down the line");
        }
        fo.first = attempt;
        if (cmd.answerId && isTop(cmd.answerId)) return faceoffWon(s, r, team, "found the No. 1 answer");
        log(s, `${s.teams[team].name}: ${cmd.answerId ? "on the board" : "miss"}. ${opponent} answer next.`);
        return;
      }
      fo.second = attempt;
      fo.turn = null;
      const firstRank = rank(fo.first.answerId);
      const secondRank = rank(attempt.answerId);
      if (firstRank === Infinity && secondRank === Infinity) {
        if (gameRules(s).faceoffAlternateOnDoubleMiss) {
          // Go down the line, starting again with the team that buzzed.
          fo.first = null;
          fo.second = null;
          fo.resets += 1;
          fo.turn = otherTeam(team);
          log(s, `Both missed. Go down the line: the next player from ${opponent} answers, then teams alternate.`);
          return;
        }
        r.faceoff = newFaceoff(s, fo.resets + 1);
        log(s, "Both missed. Rotate representatives and reopen the buzzers.");
        return;
      }
      // Equal counts: the answer given first wins (unless ties fall back to pack order).
      const secondBetter = RULES.faceoffTieGoesToFirstAnswer ? count(attempt.answerId) > count(fo.first.answerId) : secondRank < firstRank;
      const winner = secondBetter ? attempt.team : fo.first.team;
      const tied = !!attempt.answerId && !!fo.first.answerId && count(attempt.answerId) === count(fo.first.answerId);
      return faceoffWon(s, r, winner, tied ? "answered first with an equal count" : "had the higher answer");
    }
    case "playOrPass": {
      requireStage(s, "playOrPass");
      checkpoint(s, "play or pass");
      const r = s.round!;
      const chooser = r.faceoffWinner!;
      r.control = cmd.choice === "play" ? chooser : otherTeam(chooser);
      log(s, `${s.teams[chooser].name} chose to ${cmd.choice}. ${s.teams[r.control].name} play the board.`);
      setStage(s, "play");
      if (r.revealed.length >= roundQuestion(s, r).answers.length) award(s, r, r.control);
      return;
    }
    case "reveal": {
      requireStage(s, "play");
      const r = s.round!;
      const q = roundQuestion(s, r);
      requireFreshAnswer(q, r, cmd.answerId);
      checkpoint(s, `revealed "${q.answers.find((a) => a.id === cmd.answerId)!.label}"`);
      stopClock(s);
      revealAnswer(s, r, cmd.answerId, true);
      cue(s, "reveal");
      if (r.revealed.length >= q.answers.length) {
        log(s, "Board cleared!");
        award(s, r, r.control!);
      }
      return;
    }
    case "strike": {
      requireStage(s, "play");
      const r = s.round!;
      checkpoint(s, `strike ${r.strikes + 1}`);
      stopClock(s);
      r.strikes += 1;
      cue(s, "strike", { count: r.strikes });
      log(s, `Strike ${r.strikes}.`);
      if (r.strikes >= 3) {
        setStage(s, "steal");
        log(s, `${s.teams[otherTeam(r.control!)].name} get one chance to steal.`);
      }
      return;
    }
    case "stealJudge": {
      requireStage(s, "steal");
      const r = s.round!;
      if (r.steal) fail("The steal was already judged.", "awarded");
      const stealer = otherTeam(r.control!);
      if (cmd.answerId) {
        requireFreshAnswer(roundQuestion(s, r), r, cmd.answerId);
        revealAnswer(s, r, cmd.answerId, gameRules(s).stealAnswerAddsToPot);
        r.steal = { team: stealer, answerId: cmd.answerId };
        log(s, "Steal succeeds!");
        award(s, r, stealer);
      } else {
        r.steal = { team: stealer, answerId: null };
        log(s, "Steal fails.");
        award(s, r, r.control!);
        s.cue = { id: s.revision + 1, kind: "strike", count: 1 };
      }
      return;
    }
    case "revealRemaining": {
      requireStage(s, "roundResult");
      const r = s.round!;
      const q = roundQuestion(s, r);
      const ids = cmd.answerId ? [cmd.answerId] : q.answers.map((a) => a.id);
      for (const id of ids) {
        if (!q.answers.some((a) => a.id === id)) fail("That answer is not on this board.");
        revealAnswer(s, r, id, false);
      }
      cue(s, "reveal");
      return;
    }
    case "next": {
      if (s.stage === "roundResult") {
        if (s.winner) return afterWinner(s);
        const idx = s.round!.index + 1;
        if (idx < roundCount(s)) return beginRound(s, idx);
        return endMainGame(s);
      }
      if (s.stage === "suddenDeath" && s.suddenDeath?.winner) return afterWinner(s);
      return fail("Nothing to advance to yet.", "stage");
    }
    case "playOn": {
      requireStage(s, "roundResult");
      if (!gameRules(s).canPlayOnAfterTarget) fail("These rules end the game at the target.", "stage");
      if (!s.winner) fail("Nobody has reached the target yet. Start the next round.", "stage");
      const idx = s.round!.index + 1;
      if (idx >= roundCount(s)) fail("That was the last round.", "stage");
      log(s, `${s.teams[s.winner].name} reached ${gameRules(s).target}, but the teams play on.`);
      s.winner = null;
      beginRound(s, idx);
      return;
    }
    case "sdJudge": {
      requireStage(s, "suddenDeath");
      const sd = s.suddenDeath!;
      const fo = activeFaceoff(s);
      if (!fo.buzzed) fail("Nobody has buzzed in yet.", "faceoff");
      const q = s.pack.suddenDeath[sd.questionIndex];
      const top = q.answers[0];
      const team = faceoffAnswering(fo) ?? fail("Both answers are already judged.", "faceoff");
      const attempt = { team, answerId: cmd.hit ? top.id : null };
      stopClock(s);
      if (cmd.hit) {
        if (fo.first) fo.second = attempt;
        else fo.first = attempt;
        sd.topRevealed = true;
        sd.winner = team;
        sd.awardedPoints = RULES.suddenDeathAwardsPoints ? top.points * gameRules(s).suddenDeathMultiplier : 0;
        s.teams[team].score += sd.awardedPoints;
        s.winner = team;
        s.history.push({ label: "Sudden Death", awardedTo: team, points: sd.awardedPoints });
        cue(s, "win", { team });
        log(s, `${s.teams[team].name} win Sudden Death!`);
        return;
      }
      cue(s, "strike", { count: 1 });
      if (!fo.first) {
        fo.first = attempt;
        fo.turn = otherTeam(team);
        log(s, `${s.teams[team].name} missed. ${s.teams[otherTeam(team)].name} may answer.`);
        return;
      }
      fo.second = attempt;
      fo.turn = null;
      // Same question, next pair: it stays until someone finds the No. 1 answer.
      sd.faceoff = newFaceoff(s, fo.resets + 1);
      log(s, "Both missed. The next pair faces off on the same question.");
      return;
    }
    case "sdNextQuestion": {
      requireStage(s, "suddenDeath");
      const sd = s.suddenDeath!;
      if (sd.winner) fail("Sudden Death is already won.", "stage");
      if (sd.exhausted) fail("Write the next question first.", "stage");
      if (sd.faceoff.open || sd.faceoff.buzzed) fail("Finish judging this face-off first.", "faceoff");
      if (sd.questionIndex + 1 < s.pack.suddenDeath.length) {
        sd.questionIndex += 1;
        sd.faceoff = newFaceoff(s);
        sd.promptShown = false;
        log(s, "The moderator switched to another Sudden Death question.");
      } else {
        sd.exhausted = true;
        log(s, "No prepared Sudden Death questions are left. The moderator writes another one.");
      }
      return;
    }
    case "sdAddQuestion": {
      requireStage(s, "suddenDeath");
      const sd = s.suddenDeath!;
      if (sd.winner) fail("Sudden Death is already won.", "stage");
      if (!sd.exhausted) fail("Switch questions first; prepared questions come before new ones.", "stage");
      const n = s.pack.suddenDeath.length + 1;
      s.pack.suddenDeath.push({
        id: `live-q${n}`,
        prompt: cmd.prompt,
        answers: [{ id: `live-a${n}`, label: cmd.answer.label, points: cmd.answer.points, aliases: cmd.answer.aliases }],
      });
      sd.questionIndex = s.pack.suddenDeath.length - 1;
      sd.exhausted = false;
      sd.topRevealed = false;
      sd.faceoff = newFaceoff(s);
      sd.promptShown = false;
      log(s, "The moderator added a Sudden Death question.");
      return;
    }
    case "faceoffOverride": {
      requireStage(s, "playOrPass");
      const r = s.round!;
      if (r.faceoffWinner === cmd.team) fail(`${s.teams[cmd.team].name} already have control.`);
      checkpoint(s, "face-off override");
      r.faceoffWinner = cmd.team;
      s.stageId += 1;
      log(s, `Moderator ruling: ${s.teams[cmd.team].name} win the face-off.`);
      return;
    }
    case "undo": {
      if (!UNDO_STAGES.includes(s.stage)) fail("Rulings can only be undone before the round's pot is awarded.", "stage");
      const last = s.undo?.pop() ?? fail("There is nothing to undo in this round.", "stage");
      s.round = last.round;
      setStage(s, last.stage);
      s.cue = null;
      log(s, `Moderator undid: ${last.label}.`);
      return;
    }
    case "endGame": {
      if (s.stage === "final") fail("The game is already over.", "stage");
      // Stop a running Fast Money clock so no timeout fires afterwards.
      const fm = s.fastMoney;
      if (fm) {
        const turn = fm.turns[fm.turn];
        if (turn.status === "running") turn.status = "done";
        turn.deadline = null;
      }
      if (s.round && s.round.faceoff.open) s.round.faceoff.open = false;
      if (s.suddenDeath && s.suddenDeath.faceoff.open) s.suddenDeath.faceoff.open = false;
      s.endedEarly = true;
      setStage(s, "final");
      log(s, "The moderator ended the game.");
      return;
    }
    case "adjustScore": {
      s.teams[cmd.team].score = Math.max(0, s.teams[cmd.team].score + cmd.delta);
      log(s, `Score correction: ${s.teams[cmd.team].name} ${cmd.delta > 0 ? "+" : ""}${cmd.delta}.`);
      // Between rounds, a correction can change who has reached the target.
      if (s.stage === "roundResult") s.winner = targetLeader(s);
      return;
    }

    // ----- Fast Money -----
    case "fmBegin": {
      requireStage(s, "fmSetup");
      if (!s.winner) fail("No winning team yet.", "stage");
      s.fastMoney = {
        team: s.winner,
        players: [cmd.players[0], cmd.players[1]],
        turn: 0,
        turns: [newTurn(cmd.players[0]), newTurn(cmd.players[1])],
        p1Hidden: false,
        won: null,
      };
      setStage(s, "fmTurn");
      log(s, `Fast Money: ${cmd.players[0]} plays first.`);
      return;
    }
    case "fmStartClock": {
      requireStage(s, "fmTurn");
      const turn = fmActiveTurn(s);
      if (turn.status !== "ready") fail("The clock already started.", "clock");
      turn.status = "running";
      const secs = gameRules(s).fastMoneySeconds[s.fastMoney!.turn];
      turn.deadline = deadlineIn(now, secs);
      log(s, `Clock started: ${secs} seconds.`);
      return;
    }
    case "fmCapture": {
      requireStage(s, "fmTurn");
      const fm = s.fastMoney!;
      const turn = fmActiveTurn(s);
      requireRunning(turn, now);
      const qi = cmd.question;
      const q = s.pack.fastMoney[qi] ?? fail("No such question.");
      if (turn.responses[qi] !== null) fail("That question already has an answer.", "answered");
      let answerId = cmd.answerId ?? null;
      if (answerId && !q.answers.some((a) => a.id === answerId)) fail("That answer is not in the survey.");
      if (!answerId && cmd.text) answerId = matchAnswer(q, cmd.text)?.id ?? null;
      const label = answerId ? q.answers.find((a) => a.id === answerId)!.label : "";
      const text = cmd.text || label;
      if (!text) fail("Type the spoken answer or pick a survey entry.");

      if (fm.turn === 1) {
        const p1 = fm.turns[0].responses[qi];
        const sameEntry = p1?.answerId && answerId && p1.answerId === answerId;
        const sameText = p1?.text && normalizeAnswer(p1.text) === normalizeAnswer(text);
        if (p1 && (sameEntry || sameText)) {
          turn.duplicateCues += 1;
          cue(s, "duplicate");
          log(s, `Duplicate on question ${qi + 1}. Try again.`);
          return;
        }
      }
      turn.responses[qi] = { text, answerId, judgement: answerId ? "match" : null, points: 0, revealStep: 0 };
      turn.passed[qi] = false;
      const next = nextOpen(turn, qi);
      if (next === null) endTurn(s, turn);
      else turn.current = next;
      return;
    }
    case "fmPass": {
      requireStage(s, "fmTurn");
      const turn = fmActiveTurn(s);
      requireRunning(turn, now);
      if (turn.responses[cmd.question] !== null) fail("That question already has an answer.", "answered");
      turn.passed[cmd.question] = true;
      turn.current = nextOpen(turn, cmd.question) ?? cmd.question;
      return;
    }
    case "fmDuplicate": {
      requireStage(s, "fmTurn");
      const fm = s.fastMoney!;
      if (fm.turn !== 1) fail("Duplicates only apply to the second player.");
      const turn = fmActiveTurn(s);
      requireRunning(turn, now);
      turn.duplicateCues += 1;
      cue(s, "duplicate");
      return;
    }
    case "fmEndTurn": {
      requireStage(s, "fmTurn");
      endTurn(s, fmActiveTurn(s));
      return;
    }
    case "fmTimeout": {
      requireStage(s, "fmTurn");
      const turn = fmActiveTurn(s);
      if (turn.status !== "running" || !hasExpired(turn.deadline, now)) fail("The clock has not expired.", "clock");
      cue(s, "timeout");
      endTurn(s, turn);
      return;
    }
    case "fmJudge": {
      requireStage(s, "fmJudge");
      const fm = s.fastMoney!;
      const turn = fmActiveTurn(s);
      const r = turn.responses[cmd.question] ?? fail("No such question.");
      if (!r.text && cmd.judgement !== "none") fail("No answer was given, so it scores zero.");
      const q = s.pack.fastMoney[cmd.question];
      if (cmd.judgement === "match") {
        const a = q.answers.find((x) => x.id === cmd.answerId) ?? fail("Pick the survey entry that matches.");
        r.answerId = a.id;
        r.points = a.points;
      } else {
        if (cmd.judgement === "duplicate" && fm.turn !== 1) fail("Duplicates only apply to the second player.");
        r.answerId = null;
        r.points = 0;
      }
      r.judgement = cmd.judgement;
      return;
    }
    case "fmConfirmJudging": {
      requireStage(s, "fmJudge");
      const turn = fmActiveTurn(s);
      const pending = turn.responses.findIndex((r) => r!.judgement === null);
      if (pending >= 0) fail(`Judge question ${pending + 1} first.`, "judging");
      setStage(s, "fmReveal");
      return;
    }
    case "fmRevealNext": {
      requireStage(s, "fmReveal");
      const fm = s.fastMoney!;
      const turn = fmActiveTurn(s);
      const r = turn.responses.find((x) => x!.revealStep < 2);
      if (!r) fail("Everything is revealed.", "revealed");
      r!.revealStep = (r!.revealStep + 1) as 1 | 2;
      if (r!.revealStep === 2) cue(s, r!.points > 0 ? "reveal" : "strike", { count: 0 });

      const combined = fmTurnTotal(fm.turns[0], true) + (fm.turn === 1 ? fmTurnTotal(fm.turns[1], true) : 0);
      const done = fmRevealComplete(turn);
      if (fm.turn === 1 && fm.won === null && combined >= gameRules(s).fastMoneyTarget) {
        fm.won = true;
        cue(s, "win", { team: fm.team });
        log(s, `Fast Money won with ${combined}!`);
        if (!RULES.fastMoneyContinueRevealAfterWin) return void setStage(s, "final");
      }
      if (!done) return;
      if (fm.turn === 0) {
        if (gameRules(s).fastMoneyFirstPlayerCanWinAlone && combined >= gameRules(s).fastMoneyTarget) {
          fm.won = true;
          cue(s, "win", { team: fm.team });
          log(s, `${fm.players[0]} reached ${gameRules(s).fastMoneyTarget} alone!`);
          setStage(s, "final");
        }
        return;
      }
      if (fm.won === null) {
        fm.won = false;
        log(s, `Fast Money total ${combined}. Short of ${gameRules(s).fastMoneyTarget}.`);
      }
      setStage(s, "final");
      return;
    }
    case "fmHideFirst": {
      requireStage(s, "fmReveal");
      const fm = s.fastMoney!;
      if (fm.turn !== 0 || !fmRevealComplete(fm.turns[0])) fail("Reveal all of player one's answers first.");
      fm.p1Hidden = true;
      return;
    }
    case "fmStartSecond": {
      requireStage(s, "fmReveal");
      const fm = s.fastMoney!;
      if (fm.turn !== 0 || !fm.p1Hidden) fail("Hide player one's answers before player two returns.");
      fm.turn = 1;
      setStage(s, "fmTurn");
      log(s, `${fm.players[1]} plays. Needs ${Math.max(0, gameRules(s).fastMoneyTarget - fmTurnTotal(fm.turns[0]))}.`);
      return;
    }
  }
}

/** Trims and checks a team name: 1–30 characters, different from the other team. */
/** A team's picked look: one we offer, and not the other team's, so the TV can tell them apart. */
function validAvatar(s: GameState, team: TeamId, avatar: string): string {
  if (!isAvatarId(avatar)) fail("Pick one of the team looks.", "invalid");
  const other = team === "A" ? "B" : "A";
  if (s.teams[other].avatar === avatar) fail(`${s.teams[other].name} already picked that one.`, "avatarTaken");
  return avatar;
}

function validTeamName(s: GameState, team: TeamId, raw: string): string {
  const name = raw.replace(/\s+/g, " ").trim();
  if (!name) fail("Enter a team name.", "name");
  if (name.length > 30) fail("Team names can be at most 30 characters.", "name");
  const rival = s.teams[otherTeam(team)];
  if (rival.named !== false && rival.name.toLowerCase() === name.toLowerCase()) fail(`The other team is already called ${rival.name}. Pick a different name.`, "name");
  return name;
}

function safeFaceoff(s: GameState): FaceoffState | null {
  try {
    return activeFaceoff(s);
  } catch {
    return null;
  }
}

function requireRunning(turn: FmTurn, now: number) {
  if (turn.status === "ready") fail("Start the clock first.", "clock");
  if (turn.status !== "running") fail("This turn is over.", "clock");
  if (turn.deadline !== null && now > turn.deadline) fail("Time is up. That answer arrived after the clock expired.", "expired");
}

function faceoffWon(s: GameState, r: RoundState, team: TeamId, why: string) {
  r.faceoffWinner = team;
  setStage(s, "playOrPass");
  log(s, `${s.teams[team].name} ${why} and win the face-off.`);
}
