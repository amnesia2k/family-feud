import { TEAM_SLOTS, TEAM_STYLE } from "./team-palette.ts";

export type AvatarSize = "sm" | "md" | "lg";

const SIZE_CLASS: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-11 w-11 text-base",
  lg: "h-16 w-16 text-2xl",
};

/** Same name, same colour, on every screen and every visit. */
function colourFor(seed: string) {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TEAM_STYLE[TEAM_SLOTS[hash % TEAM_SLOTS.length]];
}

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

interface AvatarProps {
  name: string;
  /** Keeps the colour stable when the display name changes (a guest or user ID). */
  seed?: string;
  size?: AvatarSize;
  /** Replaces the size preset, for places sized to the screen (the TV uses vh). */
  sizeClass?: string;
}

/**
 * A guest's or host's initials on a colour picked from their name. The fallback
 * until guests pick an illustrated avatar when they join (UI revamp Phase 2).
 */
export function Avatar({ name, seed, size = "md", sizeClass }: AvatarProps) {
  const colour = colourFor(seed ?? name);
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-full font-display font-bold ${colour.fill} ${sizeClass ?? SIZE_CLASS[size]}`} role="img" aria-label={name}>
      <span aria-hidden="true">{initials(name)}</span>
    </span>
  );
}
