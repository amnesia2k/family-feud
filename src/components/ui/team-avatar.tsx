import { avatarFor, avatarSrc } from "@/platform/avatars.ts";

/**
 * A team's picked avatar, or nothing when there isn't one. It is 1em square,
 * so the caller's text size sets it, the same as the emoji it replaced (a
 * header, a TV card, the lobby).
 */
export function TeamAvatarGlyph({ avatar, className = "" }: { avatar: string | null | undefined; className?: string }) {
  const a = avatarFor(avatar);
  if (!a) return null;
  return <AvatarImage id={a.id} label={a.label} className={className} />;
}

/**
 * The avatar picture. A plain <img>: a tiny static SVG from /public that
 * next/image can't shrink further. Pass label "" where the name is said
 * elsewhere (the picker's button), so screen readers don't hear it twice.
 */
export function AvatarImage({ id, label, className = "" }: { id: Parameters<typeof avatarSrc>[0]; label: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={avatarSrc(id)} alt={label} width={64} height={64} draggable={false} className={`inline-block h-[1em] w-[1em] shrink-0 align-[-0.125em] select-none ${className}`} />
  );
}
