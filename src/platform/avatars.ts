/**
 * The looks a team can pick when its phone joins (decision U4: avatars, not a
 * mascot). Stored by `id`, so the picture can change later (illustrations
 * instead of emoji) without touching saved games.
 *
 * Shared by the engine (which validates the id) and every screen that draws one.
 */
export const AVATARS = [
  { id: "lion", emoji: "🦁", label: "Lion" },
  { id: "tiger", emoji: "🐯", label: "Tiger" },
  { id: "fox", emoji: "🦊", label: "Fox" },
  { id: "panda", emoji: "🐼", label: "Panda" },
  { id: "frog", emoji: "🐸", label: "Frog" },
  { id: "octopus", emoji: "🐙", label: "Octopus" },
  { id: "unicorn", emoji: "🦄", label: "Unicorn" },
  { id: "bee", emoji: "🐝", label: "Bee" },
  { id: "pepper", emoji: "🌶️", label: "Pepper" },
  { id: "pizza", emoji: "🍕", label: "Pizza" },
  { id: "guitar", emoji: "🎸", label: "Guitar" },
  { id: "rocket", emoji: "🚀", label: "Rocket" },
  { id: "bolt", emoji: "⚡", label: "Lightning" },
  { id: "fire", emoji: "🔥", label: "Fire" },
  { id: "star", emoji: "🌟", label: "Star" },
  { id: "crown", emoji: "👑", label: "Crown" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export const isAvatarId = (value: unknown): value is AvatarId => AVATARS.some((a) => a.id === value);

/**
 * Where an avatar's picture lives: Noto Color Emoji SVGs shipped with the app
 * (public/emoji/noto), so every phone, laptop and TV shows the same art
 * instead of each device's own emoji. `emoji` above stays for plain-text uses.
 */
export function avatarSrc(id: AvatarId): string {
  return `/emoji/noto/${id}.svg`;
}

/** The avatar for a stored id, or null for none or an id we no longer offer. */
export function avatarFor(id: string | undefined | null) {
  return AVATARS.find((a) => a.id === id) ?? null;
}
