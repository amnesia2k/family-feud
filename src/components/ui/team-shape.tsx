import type { TeamShapeName } from "./team-palette.ts";

/** Filled 24×24 paths, drawn to read at 12px on a phone and at 4m on a TV. */
const SHAPE_PATH: Record<TeamShapeName, string> = {
  circle: "M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Z",
  triangle: "M12 2.8 22.2 20.5H1.8Z",
  square: "M4 4h16v16H4Z",
  diamond: "M12 1.8 22.2 12 12 22.2 1.8 12Z",
  star: "m12 1.8 3.1 6.6 7.1.8-5.3 4.9 1.5 7.1L12 17.6l-6.4 3.6 1.5-7.1-5.3-4.9 7.1-.8Z",
  hexagon: "M7 3h10l5 9-5 9H7l-5-9Z",
  heart: "M12 21.2S2 15 2 8.6A5 5 0 0 1 12 6a5 5 0 0 1 10 2.6C22 15 12 21.2 12 21.2Z",
  bolt: "M13.5 1.8 4 13.5h6.5L9.5 22.2 20 9.8h-6.6Z",
};

interface TeamShapeProps {
  shape: TeamShapeName;
  className?: string;
  /** Read out instead of hiding the shape, when it is the only label. */
  label?: string;
}

/** A team's shape, the backup cue to its colour. Inherits `currentColor`. */
export function TeamShape({ shape, className = "h-4 w-4", label }: TeamShapeProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d={SHAPE_PATH[shape]} />
    </svg>
  );
}
