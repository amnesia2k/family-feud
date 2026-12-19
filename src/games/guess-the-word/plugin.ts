import type { AnyGamePlugin, GamePlugin, RoomSummary } from "../../platform/game-plugin.ts";
import { placingsFromScores } from "../../platform/event-scoring.ts";
import { TEAM_STYLE, type TeamSlot } from "../../components/ui/team-palette.ts";
import { applyWords, createGame, totalTurns } from "./engine.ts";
import { isWordPackPlayable, wordPackFormat } from "./pack.ts";
import { STARTER_PACKS } from "./starter-packs.ts";
import { hostCommand, MAX_PLAYERS, playerCommand, settings, type Command, type Settings, type WordPack, type WordState } from "./types.ts";
import { displayView, hostView, playerView, type DisplayView, type HostView, type PlayerView } from "./views.ts";

/** Guess the Word's ID on rooms and packs. Never rename it: stored rows use it. */
export const GUESS_THE_WORD_ID = "guess-the-word";

function summary(s: WordState): RoomSummary {
  const scores = s.scores.map((score, i) => ({ name: `${TEAM_STYLE[(i + 1) as TeamSlot].colour} team`, score }));
  const detail = s.packName;
  if (s.stage === "lobby") return { phase: "lobby", label: "Waiting for players", scores, detail };
  if (s.stage === "final") return { phase: "finished", label: "Ended", scores, detail };
  return { phase: "playing", label: `Turn ${s.turn} of ${totalTurns(s)}`, scores, detail };
}

/** Finishing places at the end: each team's members, by team score. Teams nobody joined are left out. */
function placings(s: WordState) {
  if (s.stage !== "final") return null;
  const membersOf = (team: string) => s.players.filter((p) => String(p.team) === team).map((p) => p.id);
  const teams = s.scores.map((score, i) => ({ id: String(i + 1), score })).filter((t) => membersOf(t.id).length > 0);
  return placingsFromScores(teams, membersOf);
}

export const guessTheWord: GamePlugin<WordState, Command, Settings, WordPack, HostView, DisplayView, PlayerView> = {
  id: GUESS_THE_WORD_ID,
  name: "Guess the Word",
  settings,
  packs: wordPackFormat(STARTER_PACKS),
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
  checkStart: (_settings, pack) => (pack && isWordPackPlayable(pack) ? null : "This pack isn't ready to play yet. Add more words first."),
  create: ({ roomId, code, settings: chosen, pack }) => {
    // checkStart has already refused a missing or unplayable pack.
    if (!pack) throw new Error("Guess the Word needs a pack.");
    return createGame(roomId, code, pack, chosen);
  },
  apply: applyWords,
  revision: (s) => s.revision,
  timers: (s) => ({ turn: s.stage === "turn" ? s.deadline : null }),
  timeout: () => ({ type: "timeout" }),
  hostView,
  displayView,
  playerView,
  summary,
  placings,
};

export const guessTheWordPlugin: AnyGamePlugin = guessTheWord;
