import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";

// Joining a game, when no room code is in the link.
export const alt = "Join a PartyDeck game with the room code on the big screen";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: "Join a game",
    title: "Got a room code?",
    tagline: "Your phone is the controller.",
    body: "Type the code from the big screen. No app, no account.",
    art: { kind: "code" },
  });
}
