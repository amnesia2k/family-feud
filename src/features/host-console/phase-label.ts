import type { GameState, TeamId } from "@/games/survey-says/types.ts";
import { teamName } from "./console-types.ts";

/** Where the show is, in a few words, for the console header. */
export function phaseLabel(s: GameState): string {
  const r = s.round;
  switch (s.stage) {
    case "lobby":
      return "Waiting for game to start";
    case "faceoff":
      return "Face-off round";
    case "playOrPass":
      return "Play or pass";
    case "play":
      return `${teamName(s, r?.control)} playing`;
    case "steal":
      return `${teamName(s, r?.control === "A" ? "B" : "A")} stealing`;
    case "roundResult":
      return `Round ${r!.index + 1} complete`;
    case "suddenDeath":
      return "Sudden Death";
    case "fmSetup":
      return "Fast Money · setup";
    case "fmTurn":
      return `Fast Money · player ${s.fastMoney!.turn + 1}`;
    case "fmJudge":
      return `Fast Money · scoring`;
    case "fmReveal":
      return `Fast Money · reveal`;
    case "final":
      return "Game over";
  }
}

/** The icon beside the phase label. */
export function phaseIcon(s: GameState): string {
  if (s.stage === "final") return "trophy";
  if (s.stage === "faceoff" || s.stage === "suddenDeath") return "bolt";
  if (s.stage.startsWith("fm")) return "sparkle";
  return "users";
}

/** Round progress for the header ("Round 2/5", "Lobby", "Fast Money"). */
export function roundLabel(s: GameState): string {
  const r = s.round;
  if (r) return `Round ${r.index + 1}/${s.pack.main.length}`;
  if (s.stage === "lobby") return "Lobby";
  if (s.suddenDeath) return "Sudden Death";
  if (s.fastMoney) return "Fast Money";
  return "";
}

/** The team the host is judging right now, highlighted on the scoreboard. */
export function activeTeam(s: GameState): TeamId | null {
  const r = s.round;
  if (s.stage === "play") return r?.control ?? null;
  if (s.stage === "steal") return r?.control === "A" ? "B" : r?.control === "B" ? "A" : null;
  if (s.stage === "faceoff") return r?.faceoff.buzzed ?? null;
  if (s.stage === "playOrPass") return r?.faceoffWinner ?? null;
  if (s.stage === "suddenDeath") return s.suddenDeath?.winner ?? s.suddenDeath?.faceoff.buzzed ?? null;
  if (s.stage.startsWith("fm")) return s.winner;
  return null;
}
