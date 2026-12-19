import { TeamAvatarGlyph } from "@/components/ui/team-avatar.tsx";
import { ordinal } from "@/platform/leaderboard.ts";

export interface StandingRow {
  guestId: string;
  name: string;
  avatar: string | null;
  points: number;
  rank: number;
}

/**
 * An event's leaderboard on a phone or the host's console: rank, name and
 * points, with the guest's own row marked (and added under the list when they
 * are below the top rows). Ranks are words too ("2nd"), so a tie reads right.
 */
export function GuestStandings({ rows, you, guestCount }: { rows: StandingRow[]; you?: StandingRow | null; guestCount: number }) {
  if (rows.length === 0) return <p className="text-center text-muted">No guests yet.</p>;
  const youListed = !you || rows.some((r) => r.guestId === you.guestId);
  return (
    <section aria-label="Event leaderboard" className="flex flex-col gap-2">
      {you && (
        <p className="text-center font-display text-lg font-bold">
          {you.points} {you.points === 1 ? "point" : "points"} · {ordinal(you.rank)} of {guestCount}
        </p>
      )}
      <ol className="flex flex-col gap-1.5">
        {rows.map((r) => (
          <Row key={r.guestId} row={r} mine={r.guestId === you?.guestId} />
        ))}
        {!youListed && you && (
          <>
            <li aria-hidden="true" className="text-center text-muted">
              ⋯
            </li>
            <Row row={you} mine />
          </>
        )}
      </ol>
    </section>
  );
}

function Row({ row, mine }: { row: StandingRow; mine: boolean }) {
  return (
    <li className={`flex items-center gap-3 rounded-[var(--radius-control)] border-2 px-3 py-2 ${mine ? "border-brand bg-brand text-on-brand" : "border-line bg-paper"}`}>
      <span className="w-10 shrink-0 font-display font-bold tabular">{ordinal(row.rank)}</span>
      <span className="min-w-0 flex-1 truncate font-bold">
        <TeamAvatarGlyph avatar={row.avatar} className="mr-1.5" />
        {row.name}
        {mine && <span className="sr-only"> (you)</span>}
      </span>
      <span className="shrink-0 font-display text-xl font-bold tabular">{row.points}</span>
    </li>
  );
}
