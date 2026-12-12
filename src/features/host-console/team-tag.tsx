import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import type { GameState, TeamId } from "@/games/survey-says/types.ts";
import { TEAM_SLOT, teamName } from "./console-types.ts";

/** A team's name inline in a sentence: its colour and its shape, so colour is never the only cue. */
export function TeamTag({ s, team }: { s: GameState; team: TeamId }) {
  const style = TEAM_STYLE[TEAM_SLOT[team]];
  return (
    <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 align-middle font-display text-[0.95em] leading-tight font-bold ${style.fill}`}>
      <TeamShape shape={style.shape} className="h-3 w-3 shrink-0" />
      <span className="truncate">{teamName(s, team)}</span>
    </span>
  );
}
