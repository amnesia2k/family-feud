export type RoomCodeSize = "sm" | "md" | "tv";

const SIZE_CLASS: Record<RoomCodeSize, { tile: string; gap: string }> = {
  sm: { tile: "h-9 w-8 text-lg", gap: "gap-1" },
  md: { tile: "h-14 w-12 text-3xl", gap: "gap-1.5" },
  // Readable from across the room: at least 10vh on the TV (ui-revamp-plan §5).
  tv: { tile: "h-[11vh] w-[8vh] text-[7vh]", gap: "gap-[1vh]" },
};

interface RoomCodeProps {
  code: string;
  size?: RoomCodeSize;
}

/** The room code as chunky letter tiles, spelled out letter by letter for screen readers. */
export function RoomCode({ code, size = "md" }: RoomCodeProps) {
  const s = SIZE_CLASS[size];
  const letters = code.toUpperCase().split("");
  return (
    <span className={`inline-flex ${s.gap}`} role="img" aria-label={`Room code ${letters.join(" ")}`}>
      {letters.map((letter, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`grid place-items-center rounded-[var(--radius-control)] bg-paper font-display font-bold text-ink tabular ${s.tile}`}
          style={{ boxShadow: "inset 0 0 0 2px var(--color-line), 0 var(--piece-edge) 0 var(--color-line)" }}
        >
          {letter}
        </span>
      ))}
    </span>
  );
}
