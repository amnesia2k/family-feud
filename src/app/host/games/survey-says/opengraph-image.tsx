import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";

// Survey Says, the first game in the deck.
export const alt = "Survey Says on PartyDeck: two teams, phone buzzers and Fast Money";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: "Two teams. One showdown.",
    title: "Survey Says",
    tagline: "Find the top answers.",
    body: "Phone buzzers, a big-screen board, your own questions, and Fast Money to finish.",
    art: { kind: "board" },
  });
}
