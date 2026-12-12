import type { AnyGamePlugin, GamePlugin, RoomSummary } from "../../platform/game-plugin.ts";
import { rankScores } from "../../platform/leaderboard.ts";
import { applyPoll, createPoll } from "./engine.ts";
import { hostCommand, MAX_PLAYERS, playerCommand, settings, type Command, type PollState, type Settings } from "./types.ts";
import { displayView, hostView, playerView, type DisplayView, type HostView, type PlayerView } from "./views.ts";

/** Quick Poll's ID on rooms. Never rename it: stored rows use it. */
export const QUICK_POLL_ID = "quick-poll";

/** Top players shown on the host's room card. */
const SUMMARY_PLAYERS = 3;

function summary(s: PollState): RoomSummary {
  const byId = new Map(s.players.map((p) => [p.id, p.name]));
  const scores = rankScores(s.players.map((p) => ({ id: p.id, score: s.scores[p.id] ?? 0 })))
    .slice(0, SUMMARY_PLAYERS)
    .map((r) => ({ name: byId.get(r.id) ?? "", score: r.score }));
  const players = `${s.players.length} player${s.players.length === 1 ? "" : "s"}`;
  if (s.stage === "lobby") return { phase: "lobby", label: "Waiting for players", scores, detail: players };
  if (s.stage === "finished") return { phase: "finished", label: "Finished", scores, detail: players };
  return { phase: "playing", label: `Poll ${s.round}`, scores, detail: s.poll?.question ?? "" };
}

export const quickPoll: GamePlugin<PollState, Command, Settings, null, HostView, DisplayView, PlayerView> = {
  id: QUICK_POLL_ID,
  name: "Quick Poll",
  devOnly: true,
  settings,
  hostCommand,
  playerCommand,
  join: {
    mode: "players",
    open: (s) => s.stage !== "finished",
    maxPlayers: MAX_PLAYERS,
    join: (participantId, name, avatar) => ({ type: "join", participantId, name, avatar }),
    leave: (participantId) => ({ type: "leave", participantId }),
  },
  setAvatar: (player, avatar) => ({ type: "avatar", participantId: player.participantId, avatar }),
  create: ({ roomId, code }) => createPoll(roomId, code),
  apply: applyPoll,
  revision: (s) => s.revision,
  timers: (s) => ({ vote: s.stage === "voting" ? s.deadline : null }),
  timeout: () => ({ type: "timeout" }),
  hostView,
  displayView,
  playerView,
  summary,
};

export const quickPollPlugin: AnyGamePlugin = quickPoll;
