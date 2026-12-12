import { renderShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from "@/features/share-card/share-card.tsx";

// The platform's card, for the home page and any page without its own.
export const alt = "PartyDeck: party games on your TV, played from everyone's phones";
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: "Party games for any crowd",
    title: "Game night, dealt.",
    tagline: "Big screen. Phones. Go.",
    body: "Games for weddings, birthdays and office parties. Put the board on the TV and everyone plays from their phone. Free to host.",
    art: { kind: "deck" },
  });
}
