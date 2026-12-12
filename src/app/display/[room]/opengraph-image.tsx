import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";

// A room's big-screen board.
export const alt = "A PartyDeck game board for the TV";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: "The big screen",
    title: "Put this on the TV.",
    tagline: "Everyone watches here.",
    body: "Open this link on a TV, projector or laptop and go full screen.",
    art: { kind: "tv" },
  });
}
