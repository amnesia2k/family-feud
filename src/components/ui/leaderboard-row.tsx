import { ScoreCounter } from "./score-counter.tsx";
import { TEAM_STYLE, type TeamSlot } from "./team-palette.ts";
import { TeamAvatarGlyph } from "./team-avatar.tsx";
import { TeamShape } from "./team-shape.tsx";

export type LeaderboardRowSize = "md" | "tv";

const SIZE: Record<LeaderboardRowSize, { row: string; rank: string; shape: string; icon: string; name: string; tag: string; score: string; lift: string }> = {
  md: {
    row: "gap-3 rounded-[var(--radius-panel)] px-3 py-2",
    rank: "w-6 text-lg",
    shape: "h-10 w-10 rounded-[var(--radius-control)]",
    icon: "h-6 w-6",
    name: "text-lg",
    tag: "text-xs px-2 py-0.5",
    score: "text-3xl",
    lift: "-translate-y-0.5",
  },
  // TV score panel: sized to the stage (cqh), readable from the back of the room.
  tv: {
    row: "gap-[2.4cqh] rounded-[2.6cqh] px-[2.4cqh] py-[1.6cqh]",
    rank: "w-[4cqh] text-[4cqh]",
    shape: "h-[10cqh] w-[10cqh] rounded-[2cqh]",
    icon: "h-[6cqh] w-[6cqh]",
    name: "text-[3.6cqh]",
    tag: "text-[2.2cqh] px-[1.4cqh] py-[0.3cqh]",
    score: "text-[9cqh]",
    lift: "-translate-y-[0.8cqh]",
  },
};

interface LeaderboardRowProps {
  slot: TeamSlot;
  name: string;
  score: number;
  /** Place on the leaderboard; omit for a plain score panel. */
  rank?: number;
  /** A short word above the name: "Playing", "Buzzed first", "+42". */
  tag?: string | null;
  /** Whose turn it is: the row fills with the team colour and lifts. */
  active?: boolean;
  size?: LeaderboardRowSize;
  /** The team's picked avatar (platform/avatars.ts), shown before the name. */
  avatar?: string | null;
}

/**
 * One team on the stage scoreboard: its shape, name and a rolling score
 * (ui-revamp-plan §6 › Scoring). The team colour always comes with its
 * shape, and "whose turn" is said in words by the tag too.
 */
export function LeaderboardRow({ slot, name, score, rank, tag, active = false, size = "md", avatar }: LeaderboardRowProps) {
  const team = TEAM_STYLE[slot];
  const s = SIZE[size];
  return (
    <div
      className={`flex min-w-0 items-center transition-[transform,background-color] duration-[var(--duration-pop)] ease-[var(--ease-pop)] ${s.row} ${active ? `${team.fill} ${s.lift}` : "bg-on-scene/[0.08] text-on-scene"}`}
      style={{ boxShadow: active ? `0 var(--piece-edge) 0 ${team.edge}, 0 0 5cqh color-mix(in srgb, ${team.edge} 45%, transparent)` : `inset 0 0 0 0.25cqh color-mix(in srgb, var(--color-on-scene) 12%, transparent)` }}
    >
      {rank !== undefined && <span className={`shrink-0 text-center font-display leading-none font-bold tabular opacity-80 ${s.rank}`}>{rank}</span>}
      <span
        className={`grid shrink-0 place-items-center ${s.shape} ${active ? "bg-on-scene/20" : team.fill}`}
        style={active ? undefined : { boxShadow: `0 var(--piece-edge) 0 ${team.edge}` }}
      >
        <TeamShape shape={team.shape} className={s.icon} label={`${team.colour} ${team.shape}`} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-[0.4cqh]">
        {/* The tag keeps its slot when empty, so two panels side by side line up. */}
        <span className={`rounded-full bg-accent font-display leading-tight font-bold text-on-accent ${s.tag} ${tag ? "" : "invisible"}`}>{tag ?? "–"}</span>
        <span className={`max-w-full truncate font-display leading-tight font-bold tracking-wide uppercase ${s.name}`}>
          <TeamAvatarGlyph avatar={avatar} className="mr-[0.3em]" />
          {name}
        </span>
      </span>
      <ScoreCounter value={score} className={`shrink-0 font-display leading-none font-bold ${s.score}`} />
    </div>
  );
}
