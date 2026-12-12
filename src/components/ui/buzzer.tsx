import type { CSSProperties } from "react";
import { TEAM_STYLE, type TeamSlot } from "./team-palette.ts";
import { TeamShape } from "./team-shape.tsx";

/**
 * What the buzzer is doing. Only `live` takes a press; every other state is
 * a read-out, so the label always says why nothing happens on a tap.
 */
export type BuzzerState = "live" | "pending" | "won" | "lost" | "idle" | "offline";

/** The cap's colour per state. `edge` is the solid lower edge it presses onto. */
const CAP: Record<BuzzerState, { cap: string; edge: (teamEdge: string) => string }> = {
  // A bright white cap in light and dark mode alike: the one thing on the screen to press.
  live: { cap: "bg-on-scene text-scene", edge: (teamEdge) => teamEdge },
  pending: { cap: "bg-on-scene text-scene", edge: (teamEdge) => teamEdge },
  won: { cap: "bg-accent text-on-accent", edge: () => "var(--color-accent-edge)" },
  lost: { cap: "bg-line text-muted", edge: () => "color-mix(in srgb, var(--color-ink) 22%, var(--color-line))" },
  idle: { cap: "bg-paper text-muted", edge: () => "var(--color-line)" },
  offline: { cap: "bg-line text-muted", edge: () => "color-mix(in srgb, var(--color-ink) 22%, var(--color-line))" },
};

interface BuzzerProps {
  slot: TeamSlot;
  state: BuzzerState;
  /** The word on the cap ("BUZZ!", "Too late"). Also its accessible name. */
  label: string;
  /** Fires on pointer down (faster than click, which matters in a face-off) and on Enter/Space. */
  onPress?: () => void;
}

/**
 * The big round buzzer: a chunky game piece with a thick lower edge, sitting
 * on a plate in the team's colour with its shape on the rim. Pressing pushes
 * it all the way down; `pending` holds it down until the server answers.
 * Styles under "Phone controller redesign" in globals.css.
 */
export function Buzzer({ slot, state, label, onPress }: BuzzerProps) {
  const team = TEAM_STYLE[slot];
  const look = CAP[state];
  const disabled = state !== "live";
  return (
    <div className="flex w-full justify-center [container-type:inline-size]">
      <div className={`relative grid aspect-square w-[min(78cqw,19rem)] place-items-center rounded-full p-[7%] ${team.fill}`} style={{ boxShadow: `inset 0 -6px 0 ${team.edge}` }}>
        <TeamShape shape={team.shape} className="absolute top-[3.5%] left-1/2 h-[7%] w-[7%] -translate-x-1/2 opacity-80" />
        <button
          type="button"
          disabled={disabled}
          aria-label={label}
          data-state={state}
          data-pressed={state === "pending" || undefined}
          onPointerDown={disabled ? undefined : onPress}
          onKeyDown={(e) => {
            if (!disabled && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              onPress?.();
            }
          }}
          className={`buzzer relative grid h-full w-full place-items-center rounded-full px-[10%] text-center font-display leading-[0.95] font-bold ${look.cap}`}
          style={{ "--edge": look.edge(team.edge) } as CSSProperties}
        >
          <span className={state === "live" ? "text-[clamp(2.2rem,15cqw,4rem)]" : "text-[clamp(1.4rem,9cqw,2.4rem)]"} aria-hidden="true">
            {label}
          </span>
        </button>
      </div>
    </div>
  );
}
