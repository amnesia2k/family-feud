import type { OnlineSet, PlayerRef } from "../../platform/game-plugin.ts";
import { rankScores } from "../../platform/leaderboard.ts";
import { answerCounts, question, questionSeconds } from "./engine.ts";
import type { Player, RaceState, Result, Stage } from "./types.ts";

// What each screen may see. The rule that matters: while a question is open,
// neither the board nor any phone learns the right answer, how the room is
// answering, or anyone else's choice: only how many have answered. The host
// sees the answer and the live count, to run the room.

/** A question as the room sees it: no answer key. */
export interface ShownQuestion {
  prompt: string;
  options: string[];
  category: string | null;
  seconds: number;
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
}

interface CommonView {
  code: string;
  stage: Stage;
  stageId: number;
  packName: string;
  /** 1-based number of the current question; 0 in the lobby. */
  number: number;
  total: number;
  question: ShownQuestion | null;
  /** When the options open and when answering closes (server time). */
  opensAt: number | null;
  deadline: number | null;
  answeredCount: number;
  /** Best first; ties share a rank. */
  players: PlayerRow[];
  /** The right option: only once the question is revealed. */
  correct: number | null;
  /** Answers per option: only once the question is revealed. */
  counts: number[] | null;
}

export type DisplayView = CommonView;

export interface HostView extends CommonView {
  /** The right option of the current question, even while it is open. */
  answerKey: number | null;
  /** Answers per option while the question is open, so the host can read the room. */
  liveCounts: number[] | null;
}

export interface PlayerView extends CommonView {
  you: { id: string; name: string; avatar: string | null; score: number; rank: number; streak: number } | null;
  /** This phone's own answer to the current question. */
  yourAnswer: number | null;
  /** How this phone did on the last revealed question. */
  yourResult: Result | null;
}

/** Stages where the current question's answer is out. */
const REVEALED: ReadonlySet<Stage> = new Set(["reveal", "standings", "final"]);

function hasQuestion(s: RaceState): boolean {
  return s.index >= 0 && s.index < s.pack.questions.length;
}

function common(s: RaceState, online: OnlineSet): CommonView {
  const shown = REVEALED.has(s.stage) && hasQuestion(s);
  const ranks = new Map(rankScores(s.players.map((p) => ({ id: p.id, score: s.scores[p.id] ?? 0 }))).map((r) => [r.id, r.rank]));
  const q = hasQuestion(s) ? question(s) : null;
  return {
    code: s.code,
    stage: s.stage,
    stageId: s.stageId,
    packName: s.pack.name,
    number: s.index + 1,
    total: s.pack.questions.length,
    question: q && { prompt: q.prompt, options: [...q.options], category: q.category ?? null, seconds: questionSeconds(s, q) },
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
      }))
      .sort((a, b) => a.rank - b.rank),
    correct: shown && q ? q.answer : null,
    counts: shown ? answerCounts(s) : null,
  };
}

export const displayView = (s: RaceState, online: OnlineSet): DisplayView => common(s, online);

export function hostView(s: RaceState, online: OnlineSet): HostView {
  const open = hasQuestion(s);
  return { ...common(s, online), answerKey: open ? question(s).answer : null, liveCounts: open ? answerCounts(s) : null };
}

export function playerView(s: RaceState, online: OnlineSet, me: PlayerRef): PlayerView {
  const view = common(s, online);
  const row = view.players.find((p) => p.id === me.participantId);
  const shown = REVEALED.has(s.stage);
  return {
    ...view,
    you: row ? { id: row.id, name: row.name, avatar: row.avatar, score: row.score, rank: row.rank, streak: row.streak } : null,
    yourAnswer: s.answers[me.participantId]?.choice ?? null,
    yourResult: shown ? (s.results[me.participantId] ?? null) : null,
  };
}
