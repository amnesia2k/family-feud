// Shared domain types used by the server, the rules engine, and every client view.

import type { GameRules } from "./rules.ts";

export type TeamId = "A" | "B";
export const TEAM_IDS: readonly TeamId[] = ["A", "B"];
export const otherTeam = (t: TeamId): TeamId => (t === "A" ? "B" : "A");

// ---------- Question packs ----------

export interface Answer {
  id: string;
  label: string;
  /** Raw survey count (number of respondents out of 100). */
  points: number;
  aliases: string[];
}

export interface Question {
  id: string;
  prompt: string;
  /** Answers in moderator order. Rank is derived (see rankAnswers). */
  answers: Answer[];
  /** Required for Sudden Death questions whose top count is tied. */
  designatedTopId?: string;
}

export interface Pack {
  id: string;
  name: string;
  description: string;
  /** True when the counts were authored for practice rather than surveyed. */
  practice: boolean;
  main: Question[];
  suddenDeath: Question[];
  fastMoney: Question[];
}

// ---------- Game state ----------

export type Stage =
  | "lobby"
  | "faceoff"
  | "playOrPass"
  | "play"
  | "steal"
  | "roundResult"
  | "suddenDeath"
  | "fmSetup"
  | "fmTurn"
  | "fmJudge"
  | "fmReveal"
  | "final";

export interface TeamState {
  id: TeamId;
  name: string;
  score: number;
  claimed: boolean;
  /** False until a team chooses its name on the join screen. Missing on old saves = named. */
  named?: boolean;
  /** The look the team picked on its phone (an id from platform/avatars.ts). Missing = none yet. */
  avatar?: string;
}

export interface FaceoffAttempt {
  team: TeamId;
  /** Matched answer id, or null for a miss. */
  answerId: string | null;
}

export interface FaceoffState {
  windowId: string;
  open: boolean;
  buzzed: TeamId | null;
  first: FaceoffAttempt | null;
  second: FaceoffAttempt | null;
  /**
   * Team answering now. Null until someone buzzes. Older saved states may
   * lack it, so read it through faceoffAnswering().
   */
  turn?: TeamId | null;
  /**
   * Number of times both opening players missed. Above 0 (with
   * rules.faceoffAlternateOnDoubleMiss) the face-off is going down the line:
   * teams alternate one answer at a time until someone finds a board answer.
   */
  resets: number;
}

/** Team expected to answer in a face-off, or null when nobody is due. */
export function faceoffAnswering(fo: FaceoffState): TeamId | null {
  if (!fo.buzzed || fo.second) return null;
  return fo.turn ?? (fo.first ? otherTeam(fo.first.team) : fo.buzzed);
}

export interface RoundState {
  index: number;
  questionId: string;
  multiplier: number;
  /** Every answer shown on the board (scoring or not). */
  revealed: string[];
  /** Answers that count toward the round pot. */
  scored: string[];
  strikes: number;
  faceoff: FaceoffState;
  faceoffWinner: TeamId | null;
  control: TeamId | null;
  steal: FaceoffAttempt | null;
  awardedTo: TeamId | null;
  awardedPoints: number;
  /**
   * False until the moderator shows the question on the board (after reading
   * it aloud). Missing on older saves = shown. Always public after the face-off.
   */
  promptShown?: boolean;
}

export interface SuddenDeathState {
  /** Index into pack.suddenDeath. */
  questionIndex: number;
  faceoff: FaceoffState;
  topRevealed: boolean;
  winner: TeamId | null;
  awardedPoints: number;
  /**
   * No unused Sudden Death question is left. Play pauses until the moderator
   * writes another one; Sudden Death never ends without a No. 1 answer.
   */
  exhausted: boolean;
  /** False until the moderator shows the question. Missing on older saves = shown. */
  promptShown?: boolean;
}

/**
 * Answer clock the moderator starts and resets during the main game and
 * Sudden Death, shown on the TV board. Fast Money keeps its own clock.
 */
export interface AnswerClock {
  /** Length the moderator picked; reused for the next start. */
  seconds: number;
  /** Server time the countdown ends, or null when stopped. */
  deadline: number | null;
  /** The countdown ran out and has not been reset yet. */
  expired: boolean;
}

/** State restored by "undo": the round and stage before one ruling. */
export interface UndoEntry {
  label: string;
  stage: Stage;
  round: RoundState;
}

export type FmJudgement = "match" | "none" | "duplicate";

export interface FmResponse {
  text: string;
  answerId: string | null;
  judgement: FmJudgement | null;
  points: number;
  /** 0 hidden, 1 response text shown, 2 points shown. */
  revealStep: 0 | 1 | 2;
}

export interface FmTurn {
  player: string;
  status: "ready" | "running" | "done";
  deadline: number | null;
  /** Index of the question the moderator is asking now. */
  current: number;
  responses: (FmResponse | null)[];
  passed: boolean[];
  duplicateCues: number;
}

export interface FastMoneyState {
  team: TeamId;
  players: [string, string];
  turn: 0 | 1;
  turns: [FmTurn, FmTurn];
  p1Hidden: boolean;
  won: boolean | null;
}

export type CueKind = "buzz" | "strike" | "reveal" | "duplicate" | "award" | "win" | "timeout";

export interface Cue {
  id: number;
  kind: CueKind;
  team?: TeamId;
  count?: number;
}

export interface RoundHistory {
  label: string;
  awardedTo: TeamId | null;
  points: number;
}

export interface GameState {
  roomId: string;
  code: string;
  stage: Stage;
  /** Increments on every stage transition; stale moderator commands are rejected. */
  stageId: number;
  revision: number;
  teams: Record<TeamId, TeamState>;
  pack: Pack;
  /** Rules for this game, set at creation and editable in the lobby. Missing on older saves = defaults. */
  rules?: GameRules;
  prize: string;
  round: RoundState | null;
  suddenDeath: SuddenDeathState | null;
  fastMoney: FastMoneyState | null;
  /** Missing on older saves = no clock yet. */
  clock?: AnswerClock;
  winner: TeamId | null;
  /**
   * Snapshots taken before each moderator ruling in the current round, newest
   * last, so a disputed ruling can be undone until the pot is awarded.
   * Cleared when a round starts or its pot is awarded. Missing on older saves.
   */
  undo?: UndoEntry[];
  /** The moderator ended the game before it finished. Missing on older saved states. */
  endedEarly?: boolean;
  history: RoundHistory[];
  cue: Cue | null;
  log: string[];
  createdAt: number;
}
