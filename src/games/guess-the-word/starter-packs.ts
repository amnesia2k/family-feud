import type { WordPack } from "./types.ts";

// Packs every host can play straight away. Read-only: hosts duplicate one to
// edit it. Their IDs are stored on rooms, so never rename one. Every word
// works in both modes: easy to talk around, and possible to act out.

export const PARTY_PACK_ID = "words-party";
export const NAIJA_PACK_ID = "words-naija";

export const PARTY_PACK: WordPack = {
  id: PARTY_PACK_ID,
  name: "Party Words: Everyday",
  description: "Things, jobs, animals and actions anyone can describe or act out. Good for every age.",
  words: [
    "Toothbrush", "Umbrella", "Birthday cake", "Elephant", "Swimming", "Firefighter", "Sunglasses", "Ladder",
    "Penguin", "Doctor", "Popcorn", "Bicycle", "Volcano", "Kangaroo", "Selfie", "Haircut",
    "Wedding", "Pilot", "Snowman", "Guitar", "Football", "Lion", "Alarm clock", "Pillow fight",
    "Rain", "Chef", "Balloon", "Dentist", "Monkey", "Jump rope", "Teacher", "Mirror",
    "Fishing", "Rocket", "Dancing", "Sandcastle", "Magician", "Tooth fairy", "Spider", "Painting",
    "Lift", "Ice cream", "Superhero", "Camera", "Horse riding", "Phone call", "Bubble gum", "Tennis",
    "Butterfly", "Train", "Waiter", "Lightning", "Robot", "Yawning", "Grandma", "Treasure map",
    "Sneezing", "Washing machine", "Taxi", "Boxing", "Hiccups", "Crocodile", "Juggling", "Library",
    "Hot sauce", "Statue", "Sleepwalking", "Mosquito", "Karaoke", "Traffic light", "Zebra crossing", "Hammer",
  ],
};

export const NAIJA_PACK: WordPack = {
  id: NAIJA_PACK_ID,
  name: "Party Words: Naija Mix",
  description: "Food, places, owambe and everyday life in Nigeria. Made for the aunties, the uncles and everyone in between.",
  words: [
    "Jollof rice", "Suya", "Puff-puff", "Danfo", "Okada", "Agbada", "Gele", "Owambe",
    "Pounded yam", "Egusi soup", "Chin chin", "Zobo", "Keke", "Traffic jam", "Generator", "NEPA took light",
    "Spraying money", "Aso ebi", "Small chops", "Mama put", "Area boys", "Third Mainland Bridge", "Lekki", "Abuja",
    "Nollywood", "Afrobeats", "Wedding MC", "Bride price", "Naming ceremony", "Pepper soup", "Plantain", "Moi moi",
    "Akara", "Fufu", "Ogogoro", "Palm wine", "Bole and fish", "Garri", "Amala", "Bus conductor",
    "Pastor", "Village people", "Uncle at a party", "Japa", "Buka", "Market woman", "Mechanic", "Tailor",
    "Shakara", "Gist", "Wahala", "Skelewu dance", "Shaku shaku", "Zanku", "Masquerade", "Talking drum",
    "Lagos traffic", "Fuel queue", "POS agent", "Hand fan", "Head tie", "Kola nut", "Ofada rice", "Dodo",
    "Groundnut", "Banga soup", "Pure water", "Agege bread", "Mosquito net", "Calabash", "Durbar", "Oga at the top",
  ],
};

export const STARTER_PACKS: Record<string, WordPack> = {
  [PARTY_PACK_ID]: PARTY_PACK,
  [NAIJA_PACK_ID]: NAIJA_PACK,
};
