import type { OnlineSet, PlayerRef } from "../../platform/game-plugin.ts";
import { rankScores } from "../../platform/leaderboard.ts";
import type { PointsMode, QuestionKind } from "../quiz/types.ts";
import { answerCounts, question, questionSeconds, teamScores } from "./engine.ts";
import type { Mode, Player, RaceState, Result, Stage } from "./types.ts";

// What each screen may see. The rules that matter: while a question is open,
// neither the board nor any phone learns the right answer, how the room is
// answering, or anyone else's choice: only how many have answered. The host
// sees the answer and the live count, to run the room. The 2-Step Join
// pattern is on the TV and the host's screen, never on a phone.

/** A question as the room sees it: no answer key. */
export interface ShownQuestion {
  kind: QuestionKind;
  prompt: string;
  options: string[];
  /** A picture per option (image IDs), null where an option is text only. */
  optionImages: (string | null)[];
  image: string | null;
  category: string | null;
  seconds: number;
  points: PointsMode;
}

export interface PlayerRow extends Player {
  online: boolean;
  /** Answered the current question (never which option). */
  answered: boolean;
  score: number;
  rank: number;
  /** Right answers in a row. */
  streak: number;
  /** Points from the last revealed question; null while a question is open. */
  gained: number | null;
  /** Right answers so far, and questions played, for accuracy. */
  correctCount: number;
  played: number;
}

/** A team in team mode: its players' average score. */
export interface TeamRow {
  team: number;
  score: number;
  members: number;
  rank: number;
}

interface CommonView {
  code: string;
  stage: Stage;
  stageId: number;
  packName: string;
  cover: string | null;
  mode: Mode;
  /** 1-based number of the current question; 0 in the lobby. */
  number: number;
  total: number;
  question: ShownQuestion | null;
  /** When the answers open and when answering closes (server time). */
  opensAt: number | null;
  deadline: number | null;
  answeredCount: number;
  /** Best first; ties share a rank. */
  players: PlayerRow[];
  /** Best first in team mode; empty in classic. */
  teams: TeamRow[];
  /** Phones still to tap the 2-Step Join pattern. */
  pendingCount: number;
  /** The right options: only once the question is revealed. */
  correct: number[] | null;
  /** Answers per option: only once the question is revealed. */
  counts: number[] | null;
}

export interface DisplayView extends CommonView {
  /** The 2-Step Join pattern to show; null when it is off. */
  pattern: number[] | null;
}

/** One closed question in the host's end-of-game report. */
export interface QuestionLine {
  number: number;
  prompt: string;
  players: number;
  answered: number;
  correct: number;
}

export interface HostView extends DisplayView {
  /** The right options of the current question, even while it is open. */
  answerKey: number[] | null;
  /** Answers per option while the question is open, so the host can read the room. */
  liveCounts: number[] | null;
  /** Phones waiting on 2-Step Join, so the host can remove a stranger. */
  pending: Player[];
  /** Every closed question so far, in play order. */
  report: QuestionLine[];
}

export interface PlayerView extends CommonView {
  you: { id: string; name: string; avatar: string | null; team: number | null; score: number; rank: number; streak: number } | null;
  /** This phone joined but still has to tap the 2-Step Join pattern. */
  pending: boolean;
  /** This phone's own answer to the current question. */
  yourAnswer: number | null;
  /** How this phone did on the last revealed question. */
  yourResult: Result | null;
  /** In team mode: this phone's team and where it stands. */
  yourTeam: TeamRow | null;
}

/** Stages where the current question's answer is out. */
const REVEALED: ReadonlySet<Stage> = new Set(["reveal", "standings", "final"]);

function hasQuestion(s: RaceState): boolean {
  return s.index >= 0 && s.index < s.pack.questions.length;
}

function shownQuestion(s: RaceState): ShownQuestion | null {
  if (!hasQuestion(s)) return null;
  const q = question(s);
  return {
    kind: q.kind ?? "quiz",
    prompt: q.prompt,
    options: [...q.options],
    optionImages: q.options.map((_, i) => q.optionImages?.[i] ?? null),
    image: q.image ?? null,
    category: q.category ?? null,
    seconds: questionSeconds(s, q),
    points: q.points ?? "standard",
  };
}

function rankedTeams(s: RaceState): TeamRow[] {
  const scores = teamScores(s);
  const members = new Map(scores.map((t) => [String(t.team), t.members]));
  return rankScores(scores.map((t) => ({ id: String(t.team), score: t.score }))).map((r) => ({ team: Number(r.id), score: r.score, members: members.get(r.id) ?? 0, rank: r.rank }));
}

function common(s: RaceState, online: OnlineSet): CommonView {
  const shown = REVEALED.has(s.stage) && hasQuestion(s);
  const ranks = new Map(rankScores(s.players.map((p) => ({ id: p.id, score: s.scores[p.id] ?? 0 }))).map((r) => [r.id, r.rank]));
  return {
    code: s.code,
    stage: s.stage,
    stageId: s.stageId,
    packName: s.pack.name,
    cover: s.pack.cover ?? null,
    mode: s.mode,
    number: s.index + 1,
    total: s.pack.questions.length,
    question: shownQuestion(s),
    opensAt: s.opensAt,
    deadline: s.deadline,
    answeredCount: Object.keys(s.answers).length,
    players: s.players
      .map((p) => ({
        ...p,
        online: online.has(p.id),
        answered: p.id in s.answers,
        score: s.scores[p.id] ?? 0,
        rank: ranks.get(p.id) ?? 1,
        streak: s.streaks[p.id] ?? 0,
        gained: shown ? (s.results[p.id]?.points ?? 0) : null,
        correctCount: s.correct[p.id] ?? 0,
        played: s.played[p.id] ?? 0,
      }))
      .sort((a, b) => a.rank - b.rank),
    teams: s.mode === "teams" ? rankedTeams(s) : [],
    pendingCount: s.pending.length,
    correct: shown ? [...question(s).answers] : null,
    counts: shown ? answerCounts(s) : null,
  };
}

export const displayView = (s: RaceState, online: OnlineSet): DisplayView => ({ ...common(s, online), pattern: s.pattern });

export function hostView(s: RaceState, online: OnlineSet): HostView {
  const open = hasQuestion(s);
  return {
    ...displayView(s, online),
    answerKey: open ? [...question(s).answers] : null,
    liveCounts: open ? answerCounts(s) : null,
    pending: s.pending.map((p) => ({ ...p })),
    report: s.history.map((h, i) => ({ number: i + 1, prompt: s.pack.questions[h.index]?.prompt ?? "", players: h.players, answered: h.answered, correct: h.correct })),
  };
}

export function playerView(s: RaceState, online: OnlineSet, me: PlayerRef): PlayerView {
  const view = common(s, online);
  const row = view.players.find((p) => p.id === me.participantId);
  const shown = REVEALED.has(s.stage);
  return {
    ...view,
    you: row ? { id: row.id, name: row.name, avatar: row.avatar, team: row.team, score: row.score, rank: row.rank, streak: row.streak } : null,
    pending: s.pending.some((p) => p.id === me.participantId),
    yourAnswer: s.answers[me.participantId]?.choice ?? null,
    yourResult: shown ? (s.results[me.participantId] ?? null) : null,
    yourTeam: row?.team ? (view.teams.find((t) => t.team === row.team) ?? null) : null,
  };
}
