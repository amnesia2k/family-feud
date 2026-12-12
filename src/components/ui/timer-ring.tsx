/** Seconds left at which the ring turns to the warning colour. */
const WARNING_SECONDS = 5;
const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface TimerRingProps {
  secondsLeft: number;
  totalSeconds: number;
  /** Diameter, as any CSS length ("4rem", "14vh"). */
  size?: string;
}

/**
 * A countdown ring with the seconds in the middle. It only draws what it is
 * given: the clock itself is a server deadline (timers are deadlines, never a
 * write per second), and the parent passes the seconds left.
 */
export function TimerRing({ secondsLeft, totalSeconds, size = "4.5rem" }: TimerRingProps) {
  const left = Math.max(0, Math.ceil(secondsLeft));
  const fraction = totalSeconds > 0 ? Math.min(1, left / totalSeconds) : 0;
  const warning = left <= WARNING_SECONDS;
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="timer" aria-label={`${left} seconds left`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="10" className="stroke-line" />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
          className={warning ? "stroke-strike" : "stroke-brand"}
          style={{ transition: "stroke-dashoffset 1s linear, stroke var(--duration-quick)" }}
        />
      </svg>
      <span className={`font-display font-bold tabular ${warning ? "text-strike" : "text-ink"}`} style={{ fontSize: `calc(${size} * 0.36)` }} aria-hidden="true">
        {left}
      </span>
    </span>
  );
}
