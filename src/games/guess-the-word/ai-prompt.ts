import { NAME_MAX, WORD_MAX } from "./types.ts";

// The copy-paste prompt the Packs page offers for writing a word pack with any
// AI chat assistant. Every rule it states mirrors a check in validateWordPack
// (or a limit in the pack schema), so a reply that follows it imports as a
// playable pack.

/** How many words the host can ask for. Sixty plays a long two-team game. */
export const AI_WORD_SIZES = [40, 60, 100] as const;
export type AiWordSize = (typeof AI_WORD_SIZES)[number];
export const AI_WORD_DEFAULT_SIZE: AiWordSize = 60;

/** Shape example. */
export const AI_WORD_EXAMPLE = {
  name: "Kitchen Words",
  description: "Food, cooking and things you find in a kitchen.",
  words: ["Frying pan", "Pancake", "Chef", "Blender", "Washing up"],
};

export const WORD_TOPICS_PLACEHOLDER = "[WRITE YOUR TOPICS HERE]";

export interface AiWordPromptOptions {
  topics?: string;
  notes?: string;
  count?: AiWordSize;
}

export function buildWordAiPrompt(opts: AiWordPromptOptions = {}): string {
  const topics = opts.topics?.trim() || WORD_TOPICS_PLACEHOLDER;
  const notes = opts.notes?.trim();
  const count = opts.count ?? AI_WORD_DEFAULT_SIZE;

  return `Create a word pack for Guess the Word, a party game. One player sees a word on their phone and gets their team to say it before the clock runs out, either by describing it without saying it or by acting it out in silence.

RESPONSE FORMAT: Always reply in JSON, and only JSON. Your whole reply must be one valid JSON object in the shape shown at the end. No text, headings, notes or code fences around it.

TOPICS: ${topics}
${notes ? `AUDIENCE AND NOTES: ${notes}\n` : ""}
Follow these rules exactly. The game app checks them:

1. "words" has exactly ${count} entries, all different.
2. Each entry is a word or a short phrase (at most ${WORD_MAX} characters) that most guests at a party would know.
3. Every entry can be both described and acted out: things, people's jobs, animals, actions, places, foods, famous sights. Avoid abstract ideas that are hard to act.
4. Mix easy and medium entries. Nothing offensive, and nothing that needs specialist knowledge.
5. "name" is a short, catchy pack name (${NAME_MAX} characters at most). "description" is one sentence.
6. Your response is always JSON: one valid JSON object and nothing else. No explanation before or after it, no comments inside it, no trailing commas. Use straight double quotes (") for every key and text value. If you need to ask or say something, don't: make your best choice and still reply with the JSON.

Use exactly this JSON shape. The example has ${AI_WORD_EXAMPLE.words.length} words; yours needs all ${count}.

${JSON.stringify(AI_WORD_EXAMPLE, null, 2)}`;
}
