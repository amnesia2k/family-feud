// Role-specific snapshots. The public view is what the display and team
// phones receive: it never contains future questions, unrevealed answers,
// hidden survey counts, or Fast Money responses before they are revealed.

import { currentQuestion, fmTurnTotal, gameRules, promptVisible, roundCount, roundPot } from "./engine.ts";
import type { GameRules } from "./rules.ts";
import type { AnswerClock, Cue, FaceoffState, GameState, RoundHistory, Stage, TeamId } from "./types.ts";
import { faceoffAnswering } from "./types.ts";

export interface Presence {
  A: boolean;
  B: boolean;
  display: boolean;
}

export interface PublicTile {
  rank: number;
  revealed: boolean;
  label?: string;
  points?: number;
}

export interface PublicBuzzer {
  windowId: string;
  open: boolean;
  buzzed: TeamId | null;
  /** Team expected to answer now, once someone buzzed. */
  answering: TeamId | null;
  /** Both opening players missed; teams now alternate down the line. */
  downLine: boolean;
}

export interface PublicFmRow {
  text?: string;
  points?: number;
  revealStep: 0 | 1 | 2;
}

export interface PublicView {
  roomId: string;
  code: string;
  /** Name of the question pack, shown as the game title. */
  title: string;
  /** Number of main rounds in this game. */
  rounds: number;
  stage: Stage;
  stageId: number;
  revision: number;
  teams: Record<TeamId, { id: TeamId; name: string; score: number; claimed: boolean; connected: boolean; named?: boolean; avatar?: string }>;
  prize: string;
  /** This game's rules (public: they are announced to the room anyway). */
  rules: GameRules;
  target: number;
  winner: TeamId | null;
  /** The moderator ended the game before it finished. */
  endedEarly: boolean;
  history: RoundHistory[];
  cue: Cue | null;
  /** Moderator's answer clock, in main-game and Sudden Death stages only. */
  clock: AnswerClock | null;
  round: null | {
    index: number;
    multiplier: number;
    /** Empty until the moderator shows the question. */
    prompt: string;
    promptShown: boolean;
    tiles: PublicTile[];
    strikes: number;
    pot: number;
    control: TeamId | null;
    faceoffWinner: TeamId | null;
    buzzer: PublicBuzzer;
    steal: null | { team: TeamId; success: boolean };
    awardedTo: TeamId | null;
    awardedPoints: number;
  };
  suddenDeath: null | {
    /** Empty until shown, and while the moderator writes the next question. */
    prompt: string;
    promptShown: boolean;
    buzzer: PublicBuzzer;
    top: null | { label: string; points: number };
    winner: TeamId | null;
    awardedPoints: number;
    exhausted: boolean;
  };
  fastMoney: null | {
    team: TeamId;
    players: [string, string];
    turn: 0 | 1;
    status: "ready" | "running" | "done";
    deadline: number | null;
    seconds: number;
    p1Hidden: boolean;
    /**
     * The five questions, shown beside the answers while they are scored and
     * revealed. Empty while a player is on the clock.
     */
    questions: string[];
    rows: [PublicFmRow[], PublicFmRow[]];
    /** Player 1's total is null while player 2 is playing or being scored. */
    totals: [number | null, number];
    combined: number | null;
    fmTarget: number;
    won: boolean | null;
    duplicateCues: number;
  };
}

export interface TeamView extends PublicView {
  you: TeamId;
  canBuzz: boolean;
}

function publicBuzzer(s: GameState, fo: FaceoffState): PublicBuzzer {
  return {
    windowId: fo.windowId,
    open: fo.open,
    buzzed: fo.buzzed,
    answering: faceoffAnswering(fo),
    downLine: gameRules(s).faceoffAlternateOnDoubleMiss && fo.resets > 0 && fo.buzzed !== null,
  };
}

export function publicView(s: GameState, presence: Presence): PublicView {
  const teams = {
    A: { ...s.teams.A, connected: presence.A },
    B: { ...s.teams.B, connected: presence.B },
  };
  const view: PublicView = {
    roomId: s.roomId,
    code: s.code,
    title: s.pack.name,
    rounds: roundCount(s),
    stage: s.stage,
    stageId: s.stageId,
    revision: s.revision,
    teams,
    prize: s.prize,
    rules: gameRules(s),
    target: gameRules(s).target,
    winner: s.winner,
    endedEarly: s.endedEarly === true,
    history: s.history,
    cue: s.cue,
    clock: null,
    round: null,
    suddenDeath: null,
    fastMoney: null,
  };

  const mainStages: Stage[] = ["faceoff", "playOrPass", "play", "steal", "roundResult"];
  if (s.round && mainStages.includes(s.stage)) {
    const r = s.round;
    const q = s.pack.main[r.index];
    const shown = promptVisible(s);
    view.round = {
      index: r.index,
      multiplier: r.multiplier,
      prompt: shown ? q.prompt : "",
      promptShown: shown,
      tiles: q.answers.map((a, i) =>
        r.revealed.includes(a.id) ? { rank: i + 1, revealed: true, label: a.label, points: a.points } : { rank: i + 1, revealed: false },
      ),
      strikes: r.strikes,
      pot: roundPot(s, r),
      control: r.control,
      faceoffWinner: r.faceoffWinner,
      buzzer: publicBuzzer(s, r.faceoff),
      steal: r.steal ? { team: r.steal.team, success: r.steal.answerId !== null } : null,
      awardedTo: r.awardedTo,
      awardedPoints: r.awardedPoints,
    };
  }

  if (s.suddenDeath && s.stage === "suddenDeath") {
    const sd = s.suddenDeath;
    // Empty prompt while the moderator writes the next question (none prepared are left).
    const q = sd.exhausted && !sd.winner ? null : currentQuestion(s);
    const shown = promptVisible(s);
    view.suddenDeath = {
      prompt: shown ? (q?.prompt ?? "") : "",
      promptShown: shown,
      buzzer: publicBuzzer(s, sd.faceoff),
      top: q && sd.topRevealed ? { label: q.answers[0].label, points: q.answers[0].points } : null,
      winner: sd.winner,
      awardedPoints: sd.awardedPoints,
      exhausted: sd.exhausted,
    };
  }

  if (s.clock && (view.round || view.suddenDeath) && s.stage !== "roundResult" && !s.suddenDeath?.winner) {
    view.clock = s.clock;
  }

  if (s.fastMoney && (s.stage.startsWith("fm") || s.stage === "final")) {
    const fm = s.fastMoney;
    const rows = fm.turns.map((t, ti) =>
      t.responses.map((r): PublicFmRow => {
        const hidden = ti === 0 && fm.p1Hidden;
        if (!r || hidden || r.revealStep === 0) return { revealStep: hidden ? 0 : (r?.revealStep ?? 0) };
        return r.revealStep === 1 ? { revealStep: 1, text: r.text || "—" } : { revealStep: 2, text: r.text || "—", points: r.points };
      }),
    ) as [PublicFmRow[], PublicFmRow[]];
    const p2Live = fm.turn === 1 && (s.stage === "fmTurn" || s.stage === "fmJudge");
    const p1Total = fmTurnTotal(fm.turns[0], true);
    const p2Total = fmTurnTotal(fm.turns[1], true);
    const totals: [number | null, number] = [p2Live ? null : p1Total, p2Total];
    const active = fm.turns[fm.turn];
    view.fastMoney = {
      team: fm.team,
      players: fm.players,
      turn: fm.turn,
      status: active.status,
      deadline: active.deadline,
      seconds: gameRules(s).fastMoneySeconds[fm.turn],
      p1Hidden: fm.p1Hidden,
      questions: s.stage === "fmTurn" ? [] : s.pack.fastMoney.map((q) => q.prompt),
      rows,
      totals,
      combined: p2Live ? null : p1Total + p2Total,
      fmTarget: gameRules(s).fastMoneyTarget,
      won: fm.won,
      duplicateCues: active.duplicateCues,
    };
  }
  return view;
}

export function teamView(s: GameState, presence: Presence, team: TeamId): TeamView {
  const v = publicView(s, presence);
  const buzzer = v.round?.buzzer ?? v.suddenDeath?.buzzer ?? null;
  const canBuzz = !!buzzer && buzzer.open && (s.stage === "faceoff" || (s.stage === "suddenDeath" && !s.suddenDeath?.winner));
  // During a face-off the phone is only a buzzer: no question, so nobody can
  // read ahead of the moderator. After the face-off it follows the board.
  if (v.round && s.stage === "faceoff") v.round = { ...v.round, prompt: "", promptShown: false };
  if (v.suddenDeath && !v.suddenDeath.winner) v.suddenDeath = { ...v.suddenDeath, prompt: "", promptShown: false };
  return { ...v, you: team, canBuzz };
}

export interface HostView {
  state: GameState;
  presence: Presence;
  publicView: PublicView;
}

export function hostView(s: GameState, presence: Presence): HostView {
  return { state: s, presence, publicView: publicView(s, presence) };
}
