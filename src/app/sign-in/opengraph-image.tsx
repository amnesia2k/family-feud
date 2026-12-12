import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";

// Host sign-in.
export const alt = "Sign in to host on PartyDeck";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: "Welcome back",
    title: "Your rooms are waiting.",
    tagline: "Sign in to host.",
    art: { kind: "games" },
  });
}
