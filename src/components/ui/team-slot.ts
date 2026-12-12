import type { TeamId } from "@/games/survey-says/types.ts";
import { TEAM_STYLE, type TeamSlot, type TeamStyle } from "./team-palette.ts";

/**
 * Survey Says has two teams. Team A wears slot 1 (coral circle) and Team B
 * slot 2 (blue triangle), on the phone, the TV and the host console alike.
 */
export const TEAM_SLOT: Record<TeamId, TeamSlot> = { A: 1, B: 2 };

/** A two-team game's team, as its palette slot's colour and shape. */
export function teamStyle(team: TeamId): TeamStyle {
  return TEAM_STYLE[TEAM_SLOT[team]];
}

/** The other team in a two-team game. */
export function otherTeam(team: TeamId): TeamId {
  return team === "A" ? "B" : "A";
}
