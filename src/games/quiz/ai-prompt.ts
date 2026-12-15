import { CATEGORY_MAX, MAX_OPTIONS, MAX_QUESTIONS, NAME_MAX, OPTION_MAX, PROMPT_MAX, TRUE_FALSE_OPTIONS } from "./types.ts";

// The copy-paste prompt the Packs page offers for writing a quiz pack with any
// AI chat assistant. Every rule it states mirrors a check in validateQuizPack
// (or a limit in the pack schema), so a reply that follows it imports as a
// playable pack.

/** How many questions the host can ask for. Twelve is a starter pack's size. */
export const AI_QUIZ_SIZES = [10, 12, 15, 20] as const;
export type AiQuizSize = (typeof AI_QUIZ_SIZES)[number];
export const AI_QUIZ_DEFAULT_SIZE: AiQuizSize = 12;

export const AI_QUIZ_LEVELS = ["easy", "mixed", "hard"] as const;
export type AiQuizLevel = (typeof AI_QUIZ_LEVELS)[number];

const LEVEL_RULE: Record<AiQuizLevel, string> = {
  easy: "Keep every question easy: most guests at a party should know the answer.",
  mixed: "Mix it up: mostly questions most guests know, with a few harder ones to separate the top players.",
  hard: "Make the questions challenging, for a crowd that loves trivia, but never obscure.",
};

/** Shape example. IDs are left out on purpose: the importer fills them in. */
export const AI_QUIZ_EXAMPLE = {
  name: "Kitchen Quiz",
  description: "Quick questions about food from around the world.",
  questions: [
    { category: "Food", prompt: "Which country is the home of sushi?", options: ["China", "Japan", "Korea", "Thailand"], answers: [1] },
    { category: "Food", kind: "truefalse", prompt: "Guacamole is made mainly from avocado.", options: [...TRUE_FALSE_OPTIONS], answers: [0] },
  ],
};

export const QUIZ_TOPICS_PLACEHOLDER = "[WRITE YOUR TOPICS HERE]";

export interface AiQuizPromptOptions {
  topics?: string;
  notes?: string;
  count?: AiQuizSize;
  level?: AiQuizLevel;
}

export function buildQuizAiPrompt(opts: AiQuizPromptOptions = {}): string {
  const topics = opts.topics?.trim() || QUIZ_TOPICS_PLACEHOLDER;
  const notes = opts.notes?.trim();
  const count = Math.min(opts.count ?? AI_QUIZ_DEFAULT_SIZE, MAX_QUESTIONS);
  const level = opts.level ?? "mixed";
  const last = MAX_OPTIONS - 1;

  return `Create a question pack for Quiz Race, a party quiz. Questions show on a TV and everyone answers on their phone; faster right answers score more.

RESPONSE FORMAT: Always reply in JSON, and only JSON. Your whole reply must be one valid JSON object in the shape shown at the end. No text, headings, notes or code fences around it.

TOPICS: ${topics}
${notes ? `AUDIENCE AND NOTES: ${notes}\n` : ""}
Write quiz questions about these topics. ${LEVEL_RULE[level]} Players have about 20 seconds, so questions must be quick to read and have one clearly right answer.

Follow these rules exactly. The game app checks them, and the pack can't be played if one is broken:

1. "questions" has exactly ${count} questions, all different.
2. Most questions are multiple choice with exactly ${MAX_OPTIONS} options in "options". Each option is short text (at most ${OPTION_MAX} characters), no option is empty, and no two options in a question say the same thing.
3. About one question in six is true or false instead: it has "kind": "truefalse", its "options" are exactly ${JSON.stringify(TRUE_FALSE_OPTIONS)}, and "prompt" is a statement, not a question.
4. "answers" lists the positions of the right options, counting from 0: 0 is the first option, ${last} is the last. Almost always exactly one option is right; never mark every option right. Every right answer is true and checkable.
5. Spread the right answers across positions 0 to ${last}. Don't always put the right answer first.
6. The wrong options are believable, from the same kind of thing as the right one (all countries, all years, all names...), but clearly wrong to someone who knows.
7. "prompt" is short (at most ${PROMPT_MAX} characters) and reads well aloud.
8. "category" is a short topic label for the question (at most ${CATEGORY_MAX} characters), such as "Music" or "Geography".
9. "name" is a short, catchy pack name (${NAME_MAX} characters at most). "description" is one sentence.
10. Your response is always JSON: one valid JSON object and nothing else. No explanation before or after it, no comments inside it, no trailing commas. Use straight double quotes (") for every key and text value. If you need to ask or say something, don't: make your best choice and still reply with the JSON.

Use exactly this JSON shape. The example has ${AI_QUIZ_EXAMPLE.questions.length} questions; yours needs all ${count}.

${JSON.stringify(AI_QUIZ_EXAMPLE, null, 2)}`;
}
