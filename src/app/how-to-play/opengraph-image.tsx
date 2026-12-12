import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";

// The how-it-works overview.
export const alt = "How PartyDeck works: open a room, guests scan the QR, run the show";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: "How it works",
    title: "Set up in two minutes.",
    tagline: "Then run the show.",
    body: "One big screen, the host's console and guests' phones. Plus the rules for every game.",
    art: { kind: "steps" },
  });
}
