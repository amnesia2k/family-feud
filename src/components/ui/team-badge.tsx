import { TEAM_STYLE, type TeamSlot } from "./team-palette.ts";
import { TeamAvatarGlyph } from "./team-avatar.tsx";
import { TeamShape } from "./team-shape.tsx";

export type TeamBadgeSize = "sm" | "md" | "lg";

const SIZE: Record<TeamBadgeSize, { box: string; shape: string; name: string; score: string }> = {
  sm: { box: "gap-1.5 px-2.5 py-1", shape: "h-3.5 w-3.5", name: "text-sm", score: "text-sm" },
  md: { box: "gap-2 px-3.5 py-2", shape: "h-5 w-5", name: "text-base", score: "text-xl" },
  lg: { box: "gap-3 px-5 py-3", shape: "h-7 w-7", name: "text-2xl", score: "text-4xl" },
};

interface TeamBadgeProps {
  slot: TeamSlot;
  name: string;
  score?: number;
  size?: TeamBadgeSize;
  /** Highlights the team whose turn it is. */
  active?: boolean;
  /** The team's picked avatar (platform/avatars.ts), shown before the name. */
  avatar?: string | null;
}

/** A team's chip: its colour, its shape and its name, plus the score when given. */
export function TeamBadge({ slot, name, score, size = "md", active = false, avatar }: TeamBadgeProps) {
  const team = TEAM_STYLE[slot];
  const s = SIZE[size];
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-[var(--radius-control)] font-display font-bold ${team.fill} ${s.box} ${active ? "ring-4 ring-accent ring-offset-2 ring-offset-canvas" : ""}`}
      style={{ boxShadow: `0 var(--piece-edge) 0 ${team.edge}` }}
    >
      <TeamShape shape={team.shape} className={`shrink-0 ${s.shape}`} label={`${team.colour} ${team.shape}`} />
      <TeamAvatarGlyph avatar={avatar} className={`shrink-0 ${s.name}`} />
      <span className={`min-w-0 truncate ${s.name}`}>{name}</span>
      {score !== undefined && <span className={`tabular ml-1 leading-none ${s.score}`}>{score}</span>}
    </span>
  );
}
