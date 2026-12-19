import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";

// The game catalogue.
export const alt = "Every PartyDeck game: what it is, how long it runs and what each phone does";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: "The games",
    title: "Pick tonight's game.",
    tagline: "Teams, solo, or the whole room.",
    body: "Every game on PartyDeck: who plays, how long it runs, and what guests do on their phones.",
    art: { kind: "deck" },
  });
}
