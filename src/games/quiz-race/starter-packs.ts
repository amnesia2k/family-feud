import type { QuizPack } from "../quiz/types.ts";

// Packs every host can play straight away. Read-only: hosts duplicate one to
// edit it. Their IDs are stored on rooms, so never rename one.

export const GENERAL_PACK_ID = "quiz-general";
export const NAIJA_PACK_ID = "quiz-naija";

export const GENERAL_PACK: QuizPack = {
  id: GENERAL_PACK_ID,
  name: "Party Quiz: General",
  description: "Twelve quick questions anyone can play: science, places, art and everyday facts.",
  questions: [
    { id: "g1", category: "Space", prompt: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], answer: 1 },
    { id: "g2", category: "Geography", prompt: "How many continents are there?", options: ["5", "6", "7", "8"], answer: 2 },
    { id: "g3", category: "Geography", prompt: "What is the largest ocean on Earth?", options: ["Atlantic", "Indian", "Arctic", "Pacific"], answer: 3 },
    { id: "g4", category: "Science", prompt: "Which gas do plants take in from the air to make food?", options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Helium"], answer: 1 },
    { id: "g5", category: "Maths", prompt: "How many sides does a hexagon have?", options: ["5", "6", "7", "8"], answer: 1 },
    { id: "g6", category: "Art", prompt: "Who painted the Mona Lisa?", options: ["Leonardo da Vinci", "Michelangelo", "Pablo Picasso", "Vincent van Gogh"], answer: 0 },
    { id: "g7", category: "Science", prompt: "At sea level, water boils at how many degrees Celsius?", options: ["90", "100", "110", "120"], answer: 1 },
    { id: "g8", category: "Animals", prompt: "What is the largest mammal in the world?", options: ["African elephant", "Blue whale", "Giraffe", "Hippopotamus"], answer: 1 },
    { id: "g9", category: "Geography", prompt: "What is the capital of Japan?", options: ["Seoul", "Beijing", "Tokyo", "Bangkok"], answer: 2 },
    { id: "g10", category: "Maths", prompt: "How many minutes are there in two hours?", options: ["100", "120", "140", "160"], answer: 1 },
    { id: "g11", category: "Music", prompt: "Which instrument usually has 88 keys?", options: ["Guitar", "Piano", "Violin", "Trumpet"], answer: 1 },
    { id: "g12", category: "Animals", prompt: "What do bees make from flower nectar?", options: ["Silk", "Honey", "Cotton", "Butter"], answer: 1 },
  ],
};

export const NAIJA_PACK: QuizPack = {
  id: NAIJA_PACK_ID,
  name: "Party Quiz: Naija Mix",
  description: "Twelve Nigerian favourites: geography, history, food, music, Nollywood, books and football.",
  questions: [
    { id: "n1", category: "Geography", prompt: "What is the capital of Nigeria?", options: ["Lagos", "Abuja", "Kano", "Ibadan"], answer: 1 },
    { id: "n2", category: "History", prompt: "In what year did Nigeria become independent?", options: ["1957", "1960", "1963", "1966"], answer: 1 },
    { id: "n3", category: "Geography", prompt: "Which river meets the Niger at Lokoja?", options: ["Benue", "Ogun", "Cross River", "Osun"], answer: 0 },
    { id: "n4", category: "Geography", prompt: "Which state is called the Centre of Excellence?", options: ["Lagos", "Oyo", "Rivers", "Kaduna"], answer: 0 },
    { id: "n5", category: "Food", prompt: "Egusi soup is made with which seeds?", options: ["Melon", "Groundnut", "Sesame", "Cashew"], answer: 0 },
    { id: "n6", category: "Food", prompt: "Which of these snacks is made from beans?", options: ["Puff-puff", "Akara", "Chin chin", "Dodo"], answer: 1 },
    { id: "n7", category: "Afrobeats", prompt: "Who released the album Made in Lagos?", options: ["Wizkid", "Davido", "Burna Boy", "Tiwa Savage"], answer: 0 },
    { id: "n8", category: "Afrobeats", prompt: "Burna Boy's Twice as Tall won which award in 2021?", options: ["An Oscar", "A Grammy", "A BAFTA", "An Emmy"], answer: 1 },
    { id: "n9", category: "Nollywood", prompt: "Who directed the 2016 hit The Wedding Party?", options: ["Kemi Adetiba", "Funke Akindele", "Kunle Afolayan", "Genevieve Nnaji"], answer: 0 },
    { id: "n10", category: "Books", prompt: "Who wrote Things Fall Apart?", options: ["Wole Soyinka", "Chinua Achebe", "Chimamanda Ngozi Adichie", "Ben Okri"], answer: 1 },
    { id: "n11", category: "Football", prompt: "What is the nickname of Nigeria's men's football team?", options: ["Black Stars", "Super Eagles", "Indomitable Lions", "Bafana Bafana"], answer: 1 },
    { id: "n12", category: "Languages", prompt: "Which of these means \"thank you\" in Yoruba?", options: ["Daalụ", "Na gode", "Ẹ ṣeun", "Medaase"], answer: 2 },
  ],
};

export const STARTER_PACKS: Record<string, QuizPack> = {
  [GENERAL_PACK_ID]: GENERAL_PACK,
  [NAIJA_PACK_ID]: NAIJA_PACK,
};
