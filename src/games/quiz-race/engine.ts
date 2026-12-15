import { isAvatarId } from "../../platform/avatars.ts";
import { deadlineIn, hasExpired } from "../../platform/deadline.ts";
import type { EngineResult, PlatformActor } from "../../platform/game-plugin.ts";
import { friendlyName } from "../../platform/nicknames.ts";
import { speedPoints, streakBonus } from "../quiz/scoring.ts";
import { isRightAnswer, MAX_OPTIONS, POINTS_MULTIPLIER, type QuizPack, type QuizQuestion } from "../quiz/types.ts";
import { MAX_PLAYERS, PATTERN_LENGTH, READ_SECONDS, type Command, type Mode, type Player, type RaceState, type Stage } from "./types.ts";

class Rejected extends Error {
  readonly code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}

const fail = (message: string, code: string): never => {
  throw new Rejected(message, code);
};

export interface RaceOptions {
  seconds: number;
  mode: Mode;
  teams: number;
  shuffle: boolean;
  friendlyNames: boolean;
  twoStep: boolean;
}

/**
 * A new race on a playable pack. The pack is copied (and shuffled if asked),
 * so editing it later can't change this game. `random` is only used here, so
 * the reducer itself stays deterministic.
 */
export function createRace(roomId: string, code: string, pack: QuizPack, options: RaceOptions, random: () => number = Math.random): RaceState {
  const copy = structuredClone(pack);
  if (options.shuffle) copy.questions = shuffled(copy.questions, random);
  return {
    roomId,
    code,
    revision: 0,
    stageId: 0,
    stage: "lobby",
    pack: copy,
    seconds: options.seconds,
    mode: options.mode,
    teams: options.mode === "teams" ? options.teams : 0,
    friendlyNames: options.friendlyNames,
    pattern: options.twoStep ? newPattern(random) : null,
    index: -1,
    opensAt: null,
    deadline: null,
    players: [],
    pending: [],
    answers: {},
    scores: {},
    streaks: {},
    results: {},
    correct: {},
    played: {},
    history: [],
  };
}

/**
 * The reducer. Returns a new state or the reason a command was refused; the
 * input is never changed. `stageId` is the stage the host's screen showed.
 */
export function applyRace(state: RaceState, actor: PlatformActor, cmd: Command, now: number, stageId?: number): EngineResult<RaceState> {
  const s = structuredClone(state);
  try {
    if (actor.role === "host" && stageId !== undefined && stageId !== s.stageId) fail("The game moved on. Try again.", "stale");
    step(s, actor, cmd, now);
    s.revision += 1;
    return { ok: true, state: s };
  } catch (e) {
    if (e instanceof Rejected) return { ok: false, error: e.message, code: e.code };
    throw e;
  }
}

function step(s: RaceState, actor: PlatformActor, cmd: Command, now: number) {
  const host = actor.role === "host";
  const system = actor.role === "system";
  switch (cmd.type) {
    case "start": {
      if (!host) return fail("Only the host starts the game.", "forbidden");
      if (s.stage !== "lobby") return fail("The game has already started.", "stage");
      if (s.players.length === 0) return fail("Wait for at least one player to join.", "empty");
      return openQuestion(s, 0, now);
    }
    case "answer": {
      if (actor.role !== "player") return fail("Only players answer.", "forbidden");
      if (s.stage !== "question") return fail("Answers are closed.", "closed");
      if (!s.players.some((p) => p.id === actor.participantId)) return fail("Join the game first.", "forbidden");
      if (s.opensAt !== null && now < s.opensAt) return fail("Read the question first.", "early");
      // An answer that lands on or after the deadline is late, even if the timeout hasn't run yet.
      if (hasExpired(s.deadline, now)) return fail("Time is up.", "expired");
      // First tap counts: speed points would make changing your mind a free retry.
      if (actor.participantId in s.answers) return fail("You've already answered.", "answered");
      if (cmd.choice >= question(s).options.length) return fail("No such option.", "invalid");
      s.answers[actor.participantId] = { choice: cmd.choice, at: now };
      // Everyone is in: no need to wait out the clock.
      if (s.players.every((p) => p.id in s.answers)) reveal(s);
      return;
    }
    case "verify": {
      if (actor.role !== "player") return fail("Only players join.", "forbidden");
      if (s.players.some((p) => p.id === actor.participantId)) return;
      const waiting = s.pending.find((p) => p.id === actor.participantId);
      if (!waiting || !s.pattern) return fail("Join the game first.", "forbidden");
      if (s.stage === "final") return fail("The game is over.", "closed");
      if (cmd.pattern.join() !== s.pattern.join()) return fail("That's not the pattern on the TV. Try again.", "wrong");
      s.pending = s.pending.filter((p) => p.id !== waiting.id);
      return admit(s, waiting);
    }
    case "reveal": {
      if (!host) return fail("Only the host skips the clock.", "forbidden");
      if (s.stage !== "question") return fail("Nothing to reveal.", "stage");
      return reveal(s);
    }
    case "timeout": {
      if (!system) return fail("Only the clock ends a question.", "forbidden");
      if (s.stage !== "question" || !hasExpired(s.deadline, now)) return fail("The clock has not run out.", "clock");
      return reveal(s);
    }
    case "next": {
      if (!host) return fail("Only the host moves the game on.", "forbidden");
      if (s.stage === "reveal") return isLastQuestion(s) ? moveTo(s, "final") : moveTo(s, "standings");
      if (s.stage === "standings") return openQuestion(s, s.index + 1, now);
      return fail("Nothing to move on to yet.", "stage");
    }
    case "finish": {
      if (!host) return fail("Only the host ends the game.", "forbidden");
      if (s.stage === "final") return fail("The game is already over.", "stage");
      if (s.stage === "question") reveal(s);
      return moveTo(s, "final");
    }
    case "join": {
      if (!system) return fail("Phones join through the room code.", "forbidden");
      if (s.stage === "final") return fail("The game is over.", "closed");
      if (findPlayer(s, cmd.participantId)) return;
      if (s.players.length + s.pending.length >= MAX_PLAYERS) return fail("This game is full.", "full");
      const name = s.friendlyNames ? friendlyName(cmd.participantId, takenNames(s)) : cmd.name;
      const player: Player = { id: cmd.participantId, name, avatar: validAvatar(cmd.avatar), team: null };
      // With 2-Step Join on, a phone waits until it taps the pattern on the TV.
      if (s.pattern) s.pending.push(player);
      else admit(s, player);
      return;
    }
    case "leave": {
      if (!system) return fail("Only the host removes players.", "forbidden");
      s.players = s.players.filter((p) => p.id !== cmd.participantId);
      s.pending = s.pending.filter((p) => p.id !== cmd.participantId);
      for (const map of [s.answers, s.scores, s.streaks, s.results, s.correct, s.played]) delete map[cmd.participantId];
      // The one player still out was removed: everyone left has answered.
      if (s.stage === "question" && s.players.length > 0 && s.players.every((p) => p.id in s.answers)) reveal(s);
      return;
    }
    case "avatar": {
      if (!system) return fail("Change your avatar from your phone.", "forbidden");
      const player = findPlayer(s, cmd.participantId);
      if (!player) return fail("Join the game first.", "forbidden");
      player.avatar = validAvatar(cmd.avatar);
      return;
    }
  }
}

/** The question being played. Only called while one is (index is valid from the first `start`). */
export function question(s: Pick<RaceState, "pack" | "index">): QuizQuestion {
  const q = s.pack.questions[s.index];
  if (!q) throw new Error(`No question ${s.index}.`);
  return q;
}

/** Answer time for a question, in seconds: its own, else the game's. */
export function questionSeconds(s: Pick<RaceState, "seconds">, q: QuizQuestion): number {
  return q.seconds ?? s.seconds;
}

function isLastQuestion(s: RaceState): boolean {
  return s.index >= s.pack.questions.length - 1;
}

function findPlayer(s: RaceState, id: string): Player | undefined {
  return s.players.find((p) => p.id === id) ?? s.pending.find((p) => p.id === id);
}

function takenNames(s: RaceState): Set<string> {
  return new Set([...s.players, ...s.pending].map((p) => p.name));
}

/** Into the game: a team in team mode, and a zero score. Late joiners play from the next question they see. */
function admit(s: RaceState, player: Player) {
  player.team = s.mode === "teams" ? smallestTeam(s) : null;
  s.players.push(player);
  s.scores[player.id] = 0;
  s.streaks[player.id] = 0;
  s.correct[player.id] = 0;
  s.played[player.id] = 0;
}

/** The team with the fewest players (the lowest slot on a tie), so teams stay even as phones arrive. */
function smallestTeam(s: RaceState): number {
  let best = 1;
  let bestSize = Infinity;
  for (let team = 1; team <= s.teams; team += 1) {
    const size = s.players.filter((p) => p.team === team).length;
    if (size < bestSize) {
      best = team;
      bestSize = size;
    }
  }
  return best;
}

function openQuestion(s: RaceState, index: number, now: number) {
  s.index = index;
  s.answers = {};
  s.results = {};
  s.opensAt = deadlineIn(now, READ_SECONDS);
  s.deadline = deadlineIn(s.opensAt, questionSeconds(s, question(s)));
  moveTo(s, "question");
}

/**
 * Close answering and score it: speed points (times the question's points
 * setting) plus the streak bonus for right answers. A no-points question
 * scores nothing and leaves streaks alone, but still counts for accuracy.
 */
function reveal(s: RaceState) {
  const q = question(s);
  const multiplier = POINTS_MULTIPLIER[q.points ?? "standard"];
  const limitMs = (s.deadline ?? 0) - (s.opensAt ?? 0);
  let answered = 0;
  let rightCount = 0;
  for (const p of s.players) {
    const a = s.answers[p.id];
    const right = a !== undefined && isRightAnswer(q, a.choice);
    s.played[p.id] = (s.played[p.id] ?? 0) + 1;
    if (a) answered += 1;
    if (right) {
      rightCount += 1;
      s.correct[p.id] = (s.correct[p.id] ?? 0) + 1;
    }
    if (multiplier === 0) {
      s.results[p.id] = { correct: right, points: 0 };
      continue;
    }
    if (right) {
      const streak = (s.streaks[p.id] ?? 0) + 1;
      const points = speedPoints(a.at - (s.opensAt ?? a.at), limitMs) * multiplier + streakBonus(streak);
      s.streaks[p.id] = streak;
      s.scores[p.id] = (s.scores[p.id] ?? 0) + points;
      s.results[p.id] = { correct: true, points };
    } else {
      // A wrong answer or no answer ends the run.
      s.streaks[p.id] = 0;
      s.results[p.id] = { correct: false, points: 0 };
    }
  }
  s.history.push({ index: s.index, players: s.players.length, answered, correct: rightCount });
  s.opensAt = null;
  s.deadline = null;
  moveTo(s, "reveal");
}

function moveTo(s: RaceState, stage: Stage) {
  s.stage = stage;
  s.stageId += 1;
}

/** Answers per option for the current question, in option order. */
export function answerCounts(s: Pick<RaceState, "pack" | "index" | "answers">): number[] {
  const counts = question(s).options.map(() => 0);
  for (const a of Object.values(s.answers)) if (a.choice < counts.length) counts[a.choice] += 1;
  return counts;
}

/** Each team's score: its players' average, so a bigger team has no edge. Slot order. */
export function teamScores(s: Pick<RaceState, "teams" | "players" | "scores">): { team: number; score: number; members: number }[] {
  const out: { team: number; score: number; members: number }[] = [];
  for (let team = 1; team <= s.teams; team += 1) {
    const members = s.players.filter((p) => p.team === team);
    const total = members.reduce((sum, p) => sum + (s.scores[p.id] ?? 0), 0);
    out.push({ team, score: members.length ? Math.round(total / members.length) : 0, members: members.length });
  }
  return out;
}

function validAvatar(avatar: string | undefined): string | null {
  if (avatar === undefined) return null;
  return isAvatarId(avatar) ? avatar : fail("Pick one of the avatars.", "invalid");
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Shapes to tap for 2-Step Join. Repeats are allowed, so it isn't just "each shape once". */
function newPattern(random: () => number): number[] {
  return Array.from({ length: PATTERN_LENGTH }, () => Math.floor(random() * MAX_OPTIONS));
}
