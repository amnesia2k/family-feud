import type { TeamSlot } from "@/components/ui/team-palette.ts";
import type { HostCommand } from "@/games/survey-says/protocol.ts";
import type { GameState, TeamId } from "@/games/survey-says/types.ts";

/** Sends a host command; resolves true when the engine accepted it. */
export type Run = (cmd: HostCommand) => Promise<boolean>;

/** Frees a team's phone so another can join for that team. */
export type Release = (t: TeamId) => Promise<{ ok: boolean; error?: string }>;

/** What every stage panel needs: the game and a way to send commands. */
export interface PanelProps {
  s: GameState;
  run: Run;
}

export const TEAMS = ["A", "B"] as const;

/** Team A wears slot 1 (coral circle), team B slot 2 (blue triangle): colour and shape. */
export const TEAM_SLOT: Record<TeamId, TeamSlot> = { A: 1, B: 2 };

export function teamName(s: GameState, t: TeamId | null | undefined) {
  return t ? s.teams[t].name : "";
}

/** Shared look for the console's cards: a flat paper piece with a thick border. */
export const CARD_CLASS = "flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-4 sm:p-6";

/** The small uppercase line above a card's heading. */
export const EYEBROW_CLASS = "font-display text-xs font-bold tracking-wide text-muted uppercase";
