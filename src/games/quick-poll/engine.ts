import { isAvatarId } from "../../platform/avatars.ts";
import { deadlineIn, hasExpired } from "../../platform/deadline.ts";
import type { EngineResult, PlatformActor } from "../../platform/game-plugin.ts";
import { leaders } from "../../platform/leaderboard.ts";
import { MAX_PLAYERS, type Command, type PollState } from "./types.ts";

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

export function createPoll(roomId: string, code: string): PollState {
  return { roomId, code, revision: 0, stageId: 0, stage: "lobby", players: [], round: 0, poll: null, deadline: null, votes: {}, scores: {} };
}

/**
 * The reducer. Returns a new state or the reason a command was refused; the
 * input is never changed. `stageId` is the stage the host's screen showed.
 */
export function applyPoll(state: PollState, actor: PlatformActor, cmd: Command, now: number, stageId?: number): EngineResult<PollState> {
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

function step(s: PollState, actor: PlatformActor, cmd: Command, now: number) {
  const host = actor.role === "host";
  const system = actor.role === "system";
  switch (cmd.type) {
    case "ask": {
      if (!host) return fail("Only the host asks.", "forbidden");
      if (s.stage === "voting") return fail("Reveal this poll first.", "stage");
      if (s.stage === "finished") return fail("The game is over.", "stage");
      s.poll = cmd.poll;
      s.votes = {};
      s.round += 1;
      s.deadline = deadlineIn(now, cmd.poll.seconds);
      return moveTo(s, "voting");
    }
    case "vote": {
      if (actor.role !== "player") return fail("Only players vote.", "forbidden");
      if (s.stage !== "voting" || !s.poll) return fail("Voting is closed.", "closed");
      // A vote that lands on or after the deadline is late, even if the timeout hasn't run yet.
      if (hasExpired(s.deadline, now)) return fail("Time is up.", "expired");
      if (!s.players.some((p) => p.id === actor.participantId)) return fail("Join the game first.", "forbidden");
      if (cmd.option >= s.poll.options.length) return fail("No such option.", "invalid");
      // Changing your mind before the clock ends is allowed.
      s.votes[actor.participantId] = cmd.option;
      return;
    }
    case "reveal": {
      if (!host) return fail("Only the host reveals.", "forbidden");
      if (s.stage !== "voting") return fail("Nothing to reveal.", "stage");
      return reveal(s);
    }
    case "timeout": {
      if (!system) return fail("Only the clock ends a poll.", "forbidden");
      if (s.stage !== "voting" || !hasExpired(s.deadline, now)) return fail("The clock has not run out.", "clock");
      return reveal(s);
    }
    case "finish": {
      if (!host) return fail("Only the host ends the game.", "forbidden");
      if (s.stage === "voting") reveal(s);
      return moveTo(s, "finished");
    }
    case "join": {
      if (!system) return fail("Phones join through the room code.", "forbidden");
      if (s.stage === "finished") return fail("The game is over.", "closed");
      if (s.players.length >= MAX_PLAYERS) return fail("This game is full.", "full");
      if (s.players.some((p) => p.id === cmd.participantId)) return;
      s.players.push({ id: cmd.participantId, name: cmd.name, avatar: validAvatar(cmd.avatar) });
      s.scores[cmd.participantId] = 0;
      return;
    }
    case "leave": {
      if (!system) return fail("Only the host removes players.", "forbidden");
      s.players = s.players.filter((p) => p.id !== cmd.participantId);
      delete s.votes[cmd.participantId];
      delete s.scores[cmd.participantId];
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

/** Close voting: everyone who picked a most-voted option scores a point. */
function reveal(s: PollState) {
  const top = new Set(leaders(tally(s).map((count, i) => ({ id: String(i), score: count }))));
  // Nobody voted: no favourite, no points.
  if (Object.keys(s.votes).length > 0) {
    for (const [pid, option] of Object.entries(s.votes)) if (top.has(String(option))) s.scores[pid] = (s.scores[pid] ?? 0) + 1;
  }
  s.deadline = null;
  moveTo(s, "revealed");
}

function moveTo(s: PollState, stage: PollState["stage"]) {
  s.stage = stage;
  s.stageId += 1;
}

/** Votes per option, in option order. */
export function tally(s: Pick<PollState, "poll" | "votes">): number[] {
  const counts = (s.poll?.options ?? []).map(() => 0);
  for (const option of Object.values(s.votes)) if (option < counts.length) counts[option] += 1;
  return counts;
}

function validAvatar(avatar: string | undefined): string | null {
  if (avatar === undefined) return null;
  return isAvatarId(avatar) ? avatar : fail("Pick one of the avatars.", "invalid");
}
