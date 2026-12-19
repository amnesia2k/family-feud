import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";

// Host sign-up.
export const alt = "Start hosting party games on PartyDeck";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: "Free to host",
    title: "Host your first game.",
    tagline: "Ready in two minutes.",
    body: "Only the host needs an account. Guests just scan and play.",
    art: { kind: "deck" },
  });
}
