import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";

// The host's question packs.
export const alt = "Write your own question packs on PartyDeck";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: "Question packs",
    title: "Your questions.",
    tagline: "Your crowd's in-jokes.",
    body: "Write packs for your people, or start from a built-in one.",
    art: { kind: "board" },
  });
}
