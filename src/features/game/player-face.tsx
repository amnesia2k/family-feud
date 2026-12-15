import { Avatar } from "@/components/ui/avatar.tsx";
import { TeamAvatarGlyph } from "@/components/ui/team-avatar.tsx";

/** A player's picked avatar, or their initials until they pick one. Shared by every player-mode game. */
export function PlayerFace({ name, avatar, seed, className = "h-11 w-11 text-2xl" }: { name: string; avatar: string | null; seed: string; className?: string }) {
  // Same box as a picked avatar, so rows line up whether or not a player chose one.
  if (!avatar) return <Avatar name={name} seed={seed} sizeClass={className} />;
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-full bg-surface-tint ${className}`} role="img" aria-label={name}>
      <TeamAvatarGlyph avatar={avatar} />
    </span>
  );
}
