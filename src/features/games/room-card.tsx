import Link from "next/link";
import { SiteIcon } from "@/components/site-icon";
import { Chip, type ChipTone } from "@/components/ui/chip.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { TeamBadge } from "@/components/ui/team-badge.tsx";
import type { Stage } from "@/games/survey-says/types.ts";

export interface RoomSummary {
  id: string;
  code: string;
  stage: Stage;
  teams: [string, string];
  scores: [number, number];
  packName: string;
  updatedAt: number;
}

/** Where the game is, in the words a host would use. */
function stageLabel(stage: Stage): { label: string; tone: ChipTone } {
  if (stage === "lobby") return { label: "Waiting for teams", tone: "neutral" };
  if (stage === "final") return { label: "Finished", tone: "success" };
  if (stage.startsWith("fm")) return { label: "Fast Money", tone: "accent" };
  if (stage === "roundResult") return { label: "Between rounds", tone: "brand" };
  return { label: "Round in play", tone: "brand" };
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "5 min ago", "3 h ago", "2 days ago": rooms are recent, so rough is fine. */
function ago(at: number, now: number) {
  const gap = Math.max(0, now - at);
  if (gap < MINUTE) return "just now";
  if (gap < HOUR) return `${Math.floor(gap / MINUTE)} min ago`;
  if (gap < DAY) return `${Math.floor(gap / HOUR)} h ago`;
  const days = Math.floor(gap / DAY);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

/** One open room on the games home: its code, its teams and the score. */
export function RoomCard({ room, now }: { room: RoomSummary; now: number }) {
  const stage = stageLabel(room.stage);
  return (
    <Link
      href={`/host/${room.id}`}
      className="group flex h-full flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 transition-[border-color,transform] duration-[var(--duration-quick)] hover:-translate-y-0.5 hover:border-brand"
    >
      <div className="flex items-start justify-between gap-3">
        <RoomCode code={room.code} size="sm" />
        <Chip tone={stage.tone}>{stage.label}</Chip>
      </div>
      <div className="flex flex-wrap gap-2">
        <TeamBadge slot={1} name={room.teams[0]} score={room.scores[0]} size="sm" />
        <TeamBadge slot={2} name={room.teams[1]} score={room.scores[1]} size="sm" />
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 truncate text-muted">
          {room.packName} · {ago(room.updatedAt, now)}
        </span>
        <span className="flex shrink-0 items-center gap-1 font-display font-bold text-brand">
          Resume <SiteIcon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
