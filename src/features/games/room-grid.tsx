import { EmptyState } from "@/components/ui/empty-state.tsx";
import { RoomCard, type RoomSummary } from "@/features/games/room-card.tsx";

/** Rooms as cards: skeletons while loading, a friendly empty state when there are none. */
export function RoomGrid({ rooms, now, emptyBody = "Set up a game and your room will wait here, ready to put on the TV." }: { rooms: RoomSummary[] | undefined; now: number; emptyBody?: string }) {
  if (rooms === undefined) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-[var(--radius-sheet)] bg-surface-tint" />
        ))}
      </div>
    );
  }
  if (rooms.length === 0) return <EmptyState icon="tv" title="No rooms yet" body={emptyBody} />;
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((room) => (
        <li key={room.id}>
          <RoomCard room={room} now={now} />
        </li>
      ))}
    </ul>
  );
}
