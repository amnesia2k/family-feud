import { EmptyState } from "@/components/ui/empty-state.tsx";
import { RoomCard, type RoomSummary } from "@/features/games/room-card.tsx";
import { SkeletonGrid } from "@/components/ui/state-panels.tsx";

/** Rooms as cards: skeletons while loading, a friendly empty state when there are none. */
export function RoomGrid({ rooms, now, emptyBody = "Set up a game and your room will wait here, ready to put on the TV." }: { rooms: RoomSummary[] | undefined; now: number; emptyBody?: string }) {
  if (rooms === undefined) {
    return <SkeletonGrid gridClassName="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3" itemClassName="h-40 rounded-[var(--radius-sheet)]" label="Loading your rooms" />;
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
