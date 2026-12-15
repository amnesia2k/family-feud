import { isAvatarId } from "../../platform/avatars.ts";
import { deadlineIn, hasExpired } from "../../platform/deadline.ts";
import type { EngineResult, PlatformActor } from "../../platform/game-plugin.ts";
import { MAX_PLAYERS, type Command, type Mode, type Player, type Stage, type WordPack, type WordState } from "./types.ts";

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

export interface WordOptions {
  mode: Mode;
  teams: number;
  seconds: number;
  rounds: number;
  passes: number | null;
}

/**
 * A new game on a playable pack. The words are copied and shuffled, so
 * editing the pack later can't change this game. `random` is only used here,
 * so the reducer itself stays deterministic.
 */
export function createGame(roomId: string, code: string, pack: WordPack, options: WordOptions, random: () => number = Math.random): WordState {
  return {
    roomId,
    code,
    revision: 0,
    stageId: 0,
    stage: "lobby",
    packName: pack.name,
    mode: options.mode,
    seconds: options.seconds,
    teams: options.teams,
    rounds: options.rounds,
    passLimit: options.passes,
    deck: shuffled(uniqueWords(pack.words), random),
    next: 0,
    players: [],
    scores: Array.from({ length: options.teams }, () => 0),
    turn: 0,
    turnsTaken: Array.from({ length: options.teams }, () => 0),
    giverId: null,
    deadline: null,
    turnWords: [],
    passes: 0,
    history: [],
  };
}

/**
 * The reducer. Returns a new state or the reason a command was refused; the
 * input is never changed. `stageId` is the stage the host's screen showed.
 */
export function applyWords(state: WordState, actor: PlatformActor, cmd: Command, now: number, stageId?: number): EngineResult<WordState> {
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

function step(s: WordState, actor: PlatformActor, cmd: Command, now: number) {
  const host = actor.role === "host";
  const system = actor.role === "system";
  // The clue giver runs their own turn; the host can always step in.
  const runsTurn = host || (actor.role === "player" && actor.participantId === s.giverId);
  switch (cmd.type) {
    case "start": {
      if (!host) return fail("Only the host starts the game.", "forbidden");
      if (s.stage !== "lobby") return fail("The game has already started.", "stage");
      if (emptyTeams(s) > 0) return fail("Every team needs at least one player.", "empty");
      return nextTurn(s);
    }
    case "go": {
      if (!runsTurn) return fail("Only the clue giver starts the clock.", "forbidden");
      if (s.stage !== "ready") return fail("The clock is already running.", "stage");
      if (!s.giverId) return fail("This team has nobody to give clues. Skip the turn.", "empty");
      if (s.next >= s.deck.length) return fail("The pack is out of words.", "empty");
      s.turnWords = [];
      s.passes = 0;
      s.deadline = deadlineIn(now, s.seconds);
      return moveTo(s, "turn");
    }
    case "correct":
    case "pass": {
      if (!runsTurn) return fail("Only the clue giver marks words.", "forbidden");
      if (s.stage !== "turn") return fail("The turn is over.", "closed");
      // A tap that lands on or after the deadline is late, even if the timeout hasn't run yet.
      if (hasExpired(s.deadline, now)) return fail("Time is up.", "expired");
      // The word on the phone has already changed: a double tap, or the host and giver at once.
      if (cmd.card !== s.next) return fail("That word was already marked.", "stale");
      if (cmd.type === "pass") {
        if (s.passLimit !== null && s.passes >= s.passLimit) return fail(s.passLimit === 0 ? "No passing in this game." : "No passes left this turn.", "passes");
        s.passes += 1;
      }
      const correct = cmd.type === "correct";
      s.turnWords.push({ word: s.deck[s.next], correct });
      if (correct) s.scores[teamOf(s) - 1] += 1;
      s.next += 1;
      // Out of words: the turn ends early.
      if (s.next >= s.deck.length) endTurn(s);
      return;
    }
    case "endTurn": {
      if (!host) return fail("Only the host stops the clock.", "forbidden");
      if (s.stage !== "turn") return fail("No turn is running.", "stage");
      return endTurn(s);
    }
    case "timeout": {
      if (!system) return fail("Only the clock ends a turn.", "forbidden");
      if (s.stage !== "turn" || !hasExpired(s.deadline, now)) return fail("The clock has not run out.", "clock");
      return endTurn(s);
    }
    case "fix": {
      if (!host) return fail("Only the host fixes the score.", "forbidden");
      if (s.stage !== "review") return fail("Fix words after the turn, in the review.", "stage");
      const word = s.turnWords[cmd.index];
      if (!word) return fail("No such word.", "invalid");
      word.correct = !word.correct;
      s.scores[teamOf(s) - 1] += word.correct ? 1 : -1;
      const report = s.history.at(-1);
      if (report) report.correct += word.correct ? 1 : -1;
      return;
    }
    case "skip": {
      if (!host) return fail("Only the host skips a turn.", "forbidden");
      if (s.stage !== "ready") return fail("Skip before the clock starts.", "stage");
      const team = teamPlayers(s, teamOf(s));
      // Someone else on the team can give clues: they take this turn.
      if (team.length > 1) {
        s.turnsTaken[teamOf(s) - 1] += 1;
        s.giverId = pickGiver(s);
        return;
      }
      // Nobody else on the team: the turn is skipped.
      return isLastTurn(s) || s.next >= s.deck.length ? moveTo(s, "final") : nextTurn(s);
    }
    case "next": {
      if (!host) return fail("Only the host moves the game on.", "forbidden");
      if (s.stage !== "review") return fail("Nothing to move on to yet.", "stage");
      return isLastTurn(s) || s.next >= s.deck.length ? moveTo(s, "final") : nextTurn(s);
    }
    case "finish": {
      if (!host) return fail("Only the host ends the game.", "forbidden");
      if (s.stage === "final") return fail("The game is already over.", "stage");
      if (s.stage === "turn") endTurn(s);
      return moveTo(s, "final");
    }
    case "join": {
      if (!system) return fail("Phones join through the room code.", "forbidden");
      if (s.stage === "final") return fail("The game is over.", "closed");
      if (s.players.some((p) => p.id === cmd.participantId)) return;
      if (s.players.length >= MAX_PLAYERS) return fail("This game is full.", "full");
      s.players.push({ id: cmd.participantId, name: cmd.name, avatar: validAvatar(cmd.avatar), team: smallestTeam(s) });
      // A team waiting on its first player can now play its turn.
      if (s.stage === "ready" && s.giverId === null) s.giverId = pickGiver(s);
      return;
    }
    case "leave": {
      if (!system) return fail("Only the host removes players.", "forbidden");
      // The clue giver left mid-turn: the turn ends with what they got (named in the history first).
      if (cmd.participantId === s.giverId && s.stage === "turn") endTurn(s);
      s.players = s.players.filter((p) => p.id !== cmd.participantId);
      // Before the clock starts, someone else on the team takes the turn.
      if (cmd.participantId === s.giverId && s.stage === "ready") s.giverId = pickGiver(s);
      return;
    }
    case "avatar": {
      if (!system) return fail("Change your avatar from your phone.", "forbidden");
      const player = s.players.find((p) => p.id === cmd.participantId);
      if (!player) return fail("Join the game first.", "forbidden");
      player.avatar = validAvatar(cmd.avatar);
      return;
    }
  }
}

/** The team whose turn it is (1-based): teams go in slot order, round after round. */
export function teamOf(s: Pick<WordState, "turn" | "teams">): number {
  return s.turn === 0 ? 1 : ((s.turn - 1) % s.teams) + 1;
}

/** A team's players, in the order they joined: the clue giver rotates through them. */
export function teamPlayers(s: Pick<WordState, "players">, team: number): Player[] {
  return s.players.filter((p) => p.team === team);
}

/** Every turn the game will play: each team once per round. */
export function totalTurns(s: Pick<WordState, "teams" | "rounds">): number {
  return s.teams * s.rounds;
}

function isLastTurn(s: WordState): boolean {
  return s.turn >= totalTurns(s);
}

function emptyTeams(s: WordState): number {
  let empty = 0;
  for (let team = 1; team <= s.teams; team += 1) if (teamPlayers(s, team).length === 0) empty += 1;
  return empty;
}

/** On to the next team: the TV names them and their clue giver, and waits for "go". */
function nextTurn(s: WordState) {
  s.turn += 1;
  s.turnWords = [];
  s.passes = 0;
  s.deadline = null;
  s.giverId = pickGiver(s);
  moveTo(s, "ready");
}

/** The team's next clue giver: everyone gets a go, in the order they joined. Null if the team is empty. */
function pickGiver(s: WordState): string | null {
  const team = teamOf(s);
  const players = teamPlayers(s, team);
  if (players.length === 0) return null;
  return players[s.turnsTaken[team - 1] % players.length].id;
}

/**
 * Stop the clock and show the turn's words. The word still on the phone when
 * time runs out is shown as missed, and the next turn starts on a fresh one.
 */
function endTurn(s: WordState) {
  if (s.stage === "turn" && s.next < s.deck.length) {
    s.turnWords.push({ word: s.deck[s.next], correct: false });
    s.next += 1;
  }
  const team = teamOf(s);
  const giver = s.players.find((p) => p.id === s.giverId)?.name ?? "";
  s.history.push({ team, giver, correct: s.turnWords.filter((w) => w.correct).length, passed: s.passes });
  s.turnsTaken[team - 1] += 1;
  s.deadline = null;
  moveTo(s, "review");
}

function moveTo(s: WordState, stage: Stage) {
  s.stage = stage;
  s.stageId += 1;
}

/** The team with the fewest players (the lowest slot on a tie), so teams stay even as phones arrive. */
function smallestTeam(s: WordState): number {
  let best = 1;
  let bestSize = Infinity;
  for (let team = 1; team <= s.teams; team += 1) {
    const size = teamPlayers(s, team).length;
    if (size < bestSize) {
      best = team;
      bestSize = size;
    }
  }
  return best;
}

function validAvatar(avatar: string | undefined): string | null {
  if (avatar === undefined) return null;
  return isAvatarId(avatar) ? avatar : fail("Pick one of the avatars.", "invalid");
}

/** Each word once, whatever its case: a pack with "Lagos" twice shouldn't deal it twice. */
function uniqueWords(words: string[]): string[] {
  const seen = new Set<string>();
  return words.filter((w) => {
    const key = w.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
