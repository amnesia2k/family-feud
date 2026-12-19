import type { AnyGamePlugin, GamePlugin, RoomSummary } from "../../platform/game-plugin.ts";
import { placingsFromScores } from "../../platform/event-scoring.ts";
import { rankScores } from "../../platform/leaderboard.ts";
import { isQuizPackPlayable, quizPackFormat } from "../quiz/pack.ts";
import type { QuizPack } from "../quiz/types.ts";
import { applyRace, createRace, teamScores } from "./engine.ts";
import { STARTER_PACKS } from "./starter-packs.ts";
import { hostCommand, MAX_PLAYERS, playerCommand, settings, type Command, type RaceState, type Settings } from "./types.ts";
import { displayView, hostView, playerView, type DisplayView, type HostView, type PlayerView } from "./views.ts";

/** Quiz Race's ID on rooms and packs. Never rename it: stored rows use it. */
export const QUIZ_RACE_ID = "quiz-race";

/** Top players shown on the host's room card. */
const SUMMARY_PLAYERS = 3;

function summary(s: RaceState): RoomSummary {
  const byId = new Map(s.players.map((p) => [p.id, p.name]));
  const scores = rankScores(s.players.map((p) => ({ id: p.id, score: s.scores[p.id] ?? 0 })))
    .slice(0, SUMMARY_PLAYERS)
    .map((r) => ({ name: byId.get(r.id) ?? "", score: r.score }));
  const detail = s.pack.name;
  if (s.stage === "lobby") return { phase: "lobby", label: "Waiting for players", scores, detail };
  if (s.stage === "final") return { phase: "finished", label: "Ended", scores, detail };
  return { phase: "playing", label: `Question ${s.index + 1} of ${s.pack.questions.length}`, scores, detail };
}

/** Finishing places at the end: each player in classic, each team's members in team mode. */
function placings(s: RaceState) {
  if (s.stage !== "final") return null;
  if (s.mode === "teams") {
    const teams = teamScores(s).filter((t) => t.members > 0);
    const membersOf = (team: string) => s.players.filter((p) => String(p.team) === team).map((p) => p.id);
    return placingsFromScores(teams.map((t) => ({ id: String(t.team), score: t.score })), membersOf);
  }
  return placingsFromScores(s.players.map((p) => ({ id: p.id, score: s.scores[p.id] ?? 0 })));
}

export const quizRace: GamePlugin<RaceState, Command, Settings, QuizPack, HostView, DisplayView, PlayerView> = {
  id: QUIZ_RACE_ID,
  name: "Quiz Race",
  settings,
  packs: quizPackFormat(STARTER_PACKS),
  hostCommand,
  playerCommand,
  join: {
    mode: "players",
    open: (s) => s.stage !== "final",
    maxPlayers: MAX_PLAYERS,
    join: (participantId, name, avatar) => ({ type: "join", participantId, name, avatar }),
    leave: (participantId) => ({ type: "leave", participantId }),
  },
  setAvatar: (player, avatar) => ({ type: "avatar", participantId: player.participantId, avatar }),
  checkStart: (_settings, pack) => (pack && isQuizPackPlayable(pack) ? null : "This pack isn't ready to play yet. Fix its questions first."),
  create: ({ roomId, code, settings: chosen, pack }) => {
    // checkStart has already refused a missing or unplayable pack.
    if (!pack) throw new Error("Quiz Race needs a pack.");
    return createRace(roomId, code, pack, chosen);
  },
  apply: applyRace,
  revision: (s) => s.revision,
  timers: (s) => ({ answer: s.stage === "question" ? s.deadline : null }),
  timeout: () => ({ type: "timeout" }),
  hostView,
  displayView,
  playerView,
  summary,
  placings,
};

export const quizRacePlugin: AnyGamePlugin = quizRace;
