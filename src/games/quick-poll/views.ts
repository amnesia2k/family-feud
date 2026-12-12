import type { OnlineSet, PlayerRef } from "../../platform/game-plugin.ts";
import { rankScores } from "../../platform/leaderboard.ts";
import { tally } from "./engine.ts";
import type { Player, Poll, PollState, Stage } from "./types.ts";

// What each screen may see. The rule that matters: while voting is open,
// neither the board nor any phone learns the tally or anyone else's vote,
// only how many have voted. The host sees the live count per option.

export interface PlayerRow extends Player {
  online: boolean;
  /** Voted in the current poll (never which option, outside the host view). */
  voted: boolean;
  score: number;
  rank: number;
}

interface CommonView {
  code: string;
  stage: Stage;
  stageId: number;
  round: number;
  poll: Poll | null;
  deadline: number | null;
  players: PlayerRow[];
  votedCount: number;
  /** Votes per option: only after the reveal. */
  tally: number[] | null;
  /** The most-voted options: only after the reveal. */
  favourites: number[] | null;
}

export type DisplayView = CommonView;

export interface HostView extends CommonView {
  /** The live count per option while voting, so the host knows when to reveal. */
  liveTally: number[];
}

export interface PlayerView extends CommonView {
  you: { id: string; name: string; avatar: string | null; score: number; rank: number } | null;
  /** This phone's own vote in the current poll. */
  yourVote: number | null;
}

function common(s: PollState, online: OnlineSet): CommonView {
  const ranks = new Map(rankScores(s.players.map((p) => ({ id: p.id, score: s.scores[p.id] ?? 0 }))).map((r) => [r.id, r.rank]));
  const shown = s.stage === "revealed" || s.stage === "finished";
  const counts = tally(s);
  const best = Math.max(0, ...counts);
  return {
    code: s.code,
    stage: s.stage,
    stageId: s.stageId,
    round: s.round,
    poll: s.poll,
    deadline: s.deadline,
    players: s.players
      .map((p) => ({ ...p, online: online.has(p.id), voted: p.id in s.votes, score: s.scores[p.id] ?? 0, rank: ranks.get(p.id) ?? 1 }))
      .sort((a, b) => a.rank - b.rank),
    votedCount: Object.keys(s.votes).length,
    tally: shown && s.poll ? counts : null,
    favourites: shown && s.poll && best > 0 ? counts.flatMap((c, i) => (c === best ? [i] : [])) : null,
  };
}

export const displayView = (s: PollState, online: OnlineSet): DisplayView => common(s, online);

export const hostView = (s: PollState, online: OnlineSet): HostView => ({ ...common(s, online), liveTally: tally(s) });

export function playerView(s: PollState, online: OnlineSet, me: PlayerRef): PlayerView {
  const view = common(s, online);
  const row = view.players.find((p) => p.id === me.participantId);
  return {
    ...view,
    you: row ? { id: row.id, name: row.name, avatar: row.avatar, score: row.score, rank: row.rank } : null,
    yourVote: s.votes[me.participantId] ?? null,
  };
}
