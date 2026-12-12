import { avatarFor } from "@/platform/avatars.ts";

/**
 * A team's picked avatar as a glyph, or nothing when there isn't one. Sizing
 * comes from the caller's text size, so it sits in a header or a TV card.
 */
export function TeamAvatarGlyph({ avatar, className = "" }: { avatar: string | null | undefined; className?: string }) {
  const a = avatarFor(avatar);
  if (!a) return null;
  return (
    <span role="img" aria-label={a.label} className={`leading-none ${className}`}>
      {a.emoji}
    </span>
  );
}
