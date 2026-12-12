import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";
import { SITE_URL } from "@/lib/site";

// The invite: the link a host sends the group chat, with the room's own code on it.
export const alt = "You're invited to a PartyDeck game: tap to join with your phone";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

/** Room codes are 5 letters; anything else in the link is drawn as blanks. */
const ROOM_CODE = /^[A-Z0-9]{4,8}$/;

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const raw = (await params).code.toUpperCase();
  const code = ROOM_CODE.test(raw) ? raw : undefined;
  return renderShareCard({
    eyebrow: "You're invited",
    title: code ? `Join game ${code}` : "Join the game",
    tagline: "Tap, name your team, buzz.",
    body: "Your phone becomes your team's buzzer. No app, no account.",
    art: { kind: "code", code, caption: `${SITE_URL.host}/join` },
  });
}
