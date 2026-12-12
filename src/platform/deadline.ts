/**
 * Countdowns are stored as one deadline (epoch ms), never ticked: the server
 * schedules one expiry at the deadline (convex/model/rooms.ts ›
 * scheduleTimers) and screens count down locally against server time. These
 * helpers keep every game's engine reading deadlines the same way.
 */

const MS_PER_SECOND = 1000;

/** The deadline for a countdown of `seconds` starting at `now`. */
export function deadlineIn(now: number, seconds: number): number {
  return now + seconds * MS_PER_SECOND;
}

/** Whether a countdown has run out. A cleared (null) deadline never expires. */
export function hasExpired(deadline: number | null, now: number): boolean {
  return deadline !== null && now >= deadline;
}

/** Whole seconds left, rounded up so the display shows 1 until the end; 0 when stopped or past. */
export function secondsLeft(deadline: number | null, now: number): number {
  if (deadline === null) return 0;
  return Math.max(0, Math.ceil((deadline - now) / MS_PER_SECOND));
}
