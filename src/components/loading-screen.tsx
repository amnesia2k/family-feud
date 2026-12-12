import type { CSSProperties } from "react";

/** Points on the back of each tile, like answers revealed on the board. */
const TILE_POINTS = [42, 27, 16, 9];

type LoadingScreenProps = {
  /** What we're waiting for, e.g. "Loading your packs". Dots are added for you. */
  label?: string;
  /** `screen` fills the page; `inline` sits inside a page that's already drawn. */
  variant?: "screen" | "inline";
  /** `dark` for the TV board's navy stage. */
  tone?: "light" | "dark";
};

/**
 * Our loader: a mini game board whose tiles flip over in a wave, revealing
 * their points. Pure CSS (styles under "Loader" in globals.css), so it also
 * works as a server-rendered Suspense fallback before any JS runs.
 */
export function LoadingScreen({ label = "Loading", variant = "screen", tone = "light" }: LoadingScreenProps) {
  const Tag = variant === "screen" ? "main" : "div";
  return (
    <Tag className="loader" data-variant={variant} data-tone={tone} role="status" aria-live="polite">
      <div className="loader-board" aria-hidden="true">
        {TILE_POINTS.map((points, i) => (
          <div key={points} className="loader-tile" style={{ "--i": i } as CSSProperties}>
            <div className="loader-face loader-front">
              <span>{i + 1}</span>
            </div>
            <div className="loader-face loader-back">{points}</div>
          </div>
        ))}
      </div>
      <p className="loader-label">{label}</p>
    </Tag>
  );
}
