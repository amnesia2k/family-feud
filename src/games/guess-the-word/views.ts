import type { OnlineSet, PlayerRef } from "../../platform/game-plugin.ts";
import { rankScores } from "../../platform/leaderboard.ts";
import { teamOf, teamPlayers, totalTurns } from "./engine.ts";
import type { Mode, Player, Stage, TurnReport, TurnWord, WordState } from "./types.ts";

// What each screen may see. The rule that matters: while a turn runs, the
// word in play reaches the clue giver's phone and nowhere else: not the TV,
// not the host, not the guessers. The room sees how many words the team has
// got; the words themselves come out in the review, once the clock stops.

export interface PlayerRow extends Player {
  online: boolean;
}

export interface TeamRow {
  team: number;
  score: number;
  members: number;
  /** 1 is winning; ties share a rank. */
  rank: number;
}

/** The current clue giver, as everyone may see them. */
export interface GiverRow {
  id: string;
  name: string;
  avatar: string | null;
}

interface CommonView {
  code: string;
  stage: Stage;
  stageId: number;
  packName: string;
  mode: Mode;
  seconds: number;
  /** The current turn (1-based); 0 in the lobby. */
  turn: number;
  totalTurns: number;
  /** The current round (1-based): every team plays once a round. */
  round: number;
  rounds: number;
  /** The team playing now; null in the lobby and at the end. */
  team: number | null;
  giver: GiverRow | null;
  deadline: number | null;
  /** The deck position of the word in play, sent back with got it / pass so a double tap can't count twice. */
  card: number;
  /** Words the team has got this turn (the words stay hidden until the review). */
  turnCorrect: number;
  passes: number;
  passLimit: number | null;
  wordsLeft: number;
  players: PlayerRow[];
  /** Every team in slot order, with its rank. */
  teams: TeamRow[];
  /** The last turn's words: only once the clock has stopped. */
  turnWords: TurnWord[] | null;
}

export type DisplayView = CommonView;

export interface HostView extends CommonView {
  /** Every finished turn, in play order. */
  history: TurnReport[];
}

/** What this phone does this turn: gives clues, guesses with their team, or watches another team play. */
export type Role = "giver" | "guesser" | "watcher";

export interface PlayerView extends CommonView {
  you: Player | null;
  role: Role | null;
  /** The word to get across: only on the clue giver's phone, only while the clock runs. */
  word: string | null;
}

/** Stages with a team on the clock or just off it. */
const PLAYING: ReadonlySet<Stage> = new Set(["ready", "turn", "review"]);

function rankedTeams(s: WordState): TeamRow[] {
  const rows = s.scores.map((score, i) => ({ id: String(i + 1), score }));
  const ranks = new Map(rankScores(rows).map((r) => [r.id, r.rank]));
  return s.scores.map((score, i) => ({ team: i + 1, score, members: teamPlayers(s, i + 1).length, rank: ranks.get(String(i + 1)) ?? 1 }));
}

function common(s: WordState, online: OnlineSet): CommonView {
  const playing = PLAYING.has(s.stage);
  const giver = playing ? s.players.find((p) => p.id === s.giverId) : undefined;
  const turns = totalTurns(s);
  return {
    code: s.code,
    stage: s.stage,
    stageId: s.stageId,
    packName: s.packName,
    mode: s.mode,
    seconds: s.seconds,
    turn: s.turn,
    totalTurns: turns,
    round: s.turn === 0 ? 0 : Math.ceil(s.turn / s.teams),
    rounds: s.rounds,
    team: playing ? teamOf(s) : null,
    giver: giver ? { id: giver.id, name: giver.name, avatar: giver.avatar } : null,
    deadline: s.deadline,
    card: s.next,
    turnCorrect: s.turnWords.filter((w) => w.correct).length,
    passes: s.passes,
    passLimit: s.passLimit,
    wordsLeft: Math.max(0, s.deck.length - s.next),
    players: s.players.map((p) => ({ ...p, online: online.has(p.id) })),
    teams: rankedTeams(s),
    turnWords: s.stage === "review" || s.stage === "final" ? s.turnWords.map((w) => ({ ...w })) : null,
  };
}

export const displayView = (s: WordState, online: OnlineSet): DisplayView => common(s, online);

export const hostView = (s: WordState, online: OnlineSet): HostView => ({ ...common(s, online), history: s.history.map((h) => ({ ...h })) });

export function playerView(s: WordState, online: OnlineSet, me: PlayerRef): PlayerView {
  const view = common(s, online);
  const you = s.players.find((p) => p.id === me.participantId) ?? null;
  const role: Role | null = !you || view.team === null ? null : you.id === s.giverId ? "giver" : you.team === view.team ? "guesser" : "watcher";
  return {
    ...view,
    you: you ? { ...you } : null,
    role,
    word: role === "giver" && s.stage === "turn" && s.next < s.deck.length ? s.deck[s.next] : null,
  };
}
