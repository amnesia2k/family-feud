import Link from "next/link";
import { SiteIcon } from "@/components/site-icon";
import { Chip, type ChipTone } from "@/components/ui/chip.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { TeamBadge } from "@/components/ui/team-badge.tsx";
import type { TeamSlot } from "@/components/ui/team-palette.ts";
import type { RoomSummary as GameSummary } from "@/platform/game-plugin.ts";

/** A room in the host's list: its game's summary plus where and when. */
export interface RoomSummary extends GameSummary {
  id: string;
  code: string;
  gameName: string;
  updatedAt: number;
}

const PHASE_TONE: Record<GameSummary["phase"], ChipTone> = { lobby: "neutral", playing: "brand", finished: "success" };

/** Teams wear palette slots in order, as they do in the game. */
const SLOTS: TeamSlot[] = [1, 2, 3, 4, 5, 6, 7, 8];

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

/** One room on the games home: its code, its game, the scores. An ended game offers its details, not a resume. */
export function RoomCard({ room, now }: { room: RoomSummary; now: number }) {
  return (
    <Link
      href={`/host/${room.id}`}
      className="group flex h-full flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 transition-[border-color,transform] duration-[var(--duration-quick)] hover:-translate-y-0.5 hover:border-brand"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <RoomCode code={room.code} size="sm" />
        <Chip tone={PHASE_TONE[room.phase]}>{room.label}</Chip>
      </div>
      <p className="-mb-2 font-display text-sm font-bold text-muted">{room.gameName}</p>
      {room.scores.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {room.scores.slice(0, SLOTS.length).map((s, i) => (
            <TeamBadge key={i} slot={SLOTS[i]} name={s.name} score={s.score} size="sm" />
          ))}
        </div>
      )}
      <div className="mt-auto flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 truncate text-muted">
          {room.detail} · {ago(room.updatedAt, now)}
        </span>
        <span className="flex shrink-0 items-center gap-1 font-display font-bold text-brand">
          {room.phase === "finished" ? "View details" : "Resume"} <SiteIcon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
