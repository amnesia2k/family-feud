/**
 * Motion tokens for Motion/GSAP, mirroring the CSS ones in globals.css
 * (creative plan › Motion): pop for things arriving, flip for reveal tiles,
 * slide for phase changes, count for scores rolling up.
 */

/** Cubic-bezier curves, as Motion's `ease` arrays. */
export const EASE = {
  pop: [0.34, 1.56, 0.64, 1],
  flip: [0.65, 0, 0.35, 1],
  slide: [0.22, 1, 0.36, 1],
} as const;

/** Durations in seconds (Motion's unit). */
export const DURATION = {
  quick: 0.12,
  pop: 0.32,
  slide: 0.45,
  flip: 0.6,
  count: 0.9,
} as const;
