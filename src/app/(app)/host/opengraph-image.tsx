import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";

// The host area: the games list, packs, settings and consoles.
export const alt = "Host party games on PartyDeck";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: "For hosts",
    title: "Run the party.",
    tagline: "Pick a game. Deal it.",
    body: "Your games, your question packs and your look, all in one place.",
    art: { kind: "games" },
  });
}
