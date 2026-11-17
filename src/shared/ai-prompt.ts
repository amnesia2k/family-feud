import { RULES } from "./rules.ts";
import { SECTION_REQUIREMENTS } from "./pack.ts";

// The copy-paste prompt the packs page offers for building a pack with any AI
// chat assistant. Every rule it states mirrors a check in validatePack, so a
// reply that follows it imports as a playable pack.

/** Section sizes the prompt asks for. Main and Fast Money are fixed by the rules. */
export const AI_PACK_SIZES = {
  main: SECTION_REQUIREMENTS.main.min,
  suddenDeath: 3,
  fastMoney: SECTION_REQUIREMENTS.fastMoney.min,
} as const;

/** Shape example. IDs are left out on purpose: the importer fills them in. */
export const AI_PACK_EXAMPLE = {
  name: "Breakfast Showdown",
  description: "Survey questions all about the most important meal of the day.",
  practice: true,
  main: [
    {
      prompt: "Name something people put on toast.",
      answers: [
        { label: "Butter", points: 38, aliases: ["margarine"] },
        { label: "Jam", points: 24, aliases: ["jelly", "preserves"] },
        { label: "Peanut butter", points: 14, aliases: ["pb"] },
        { label: "Avocado", points: 9, aliases: ["guacamole"] },
        { label: "Eggs", points: 7, aliases: ["egg"] },
      ],
    },
  ],
  suddenDeath: [
    {
      prompt: "Name a breakfast drink.",
      answers: [
        { label: "Coffee", points: 52, aliases: ["espresso", "latte"] },
        { label: "Orange juice", points: 27, aliases: ["oj", "juice"] },
        { label: "Tea", points: 13, aliases: [] },
      ],
    },
  ],
  fastMoney: [
    {
      prompt: "Name a breakfast cereal.",
      answers: [
        { label: "Corn flakes", points: 30, aliases: ["cornflakes"] },
        { label: "Cheerios", points: 22, aliases: [] },
        { label: "Granola", points: 15, aliases: ["muesli"] },
        { label: "Frosted flakes", points: 12, aliases: ["frosties"] },
      ],
    },
  ],
};

export const TOPICS_PLACEHOLDER = "[WRITE YOUR TOPICS HERE]";

export interface AiPromptOptions {
  topics?: string;
  notes?: string;
  /** Sudden Death and Fast Money are optional; both default to included. */
  suddenDeath?: boolean;
  fastMoney?: boolean;
}

export function buildAiPackPrompt(opts: AiPromptOptions = {}): string {
  const topics = opts.topics?.trim() || TOPICS_PLACEHOLDER;
  const notes = opts.notes?.trim();
  const withSd = opts.suddenDeath ?? true;
  const withFm = opts.fastMoney ?? true;
  const { main, suddenDeath, fastMoney } = AI_PACK_SIZES;
  const example = {
    ...AI_PACK_EXAMPLE,
    suddenDeath: withSd ? AI_PACK_EXAMPLE.suddenDeath : [],
    fastMoney: withFm ? AI_PACK_EXAMPLE.fastMoney : [],
  };
  const sdRule = withSd
    ? `"suddenDeath" (optional tie-breakers) has exactly ${suddenDeath} questions with 3 to 5 answers each. Players only try to guess the No. 1 answer here, so pick questions with one clear favourite.`
    : `"suddenDeath" is optional and NOT wanted: leave it as an empty list [].`;
  const fmRule = withFm
    ? `"fastMoney" (optional bonus round) has exactly ${fastMoney} questions with 4 to 8 answers each. Players have seconds to answer, so keep these quick and simple.`
    : `"fastMoney" is optional and NOT wanted: leave it as an empty list [].`;
  const extras = [withSd && "suddenDeath", withFm && "fastMoney"].filter(Boolean);
  const shapeNote = extras.length
    ? `The example has one question per section; yours needs the full counts above.`
    : `The example has one main question; yours needs all ${main}.`;

  return `Create a question pack for a Family Feud-style survey game ("We surveyed 100 people...").

TOPICS: ${topics}
${notes ? `AUDIENCE AND NOTES: ${notes}\n` : ""}
Write survey questions about these topics, each with the most popular answers 100 people would give. Use real published survey results where you know them. Otherwise, estimate realistically how ${RULES.surveySize} ordinary people would answer. Questions should be fun, clear, and easy to understand when read aloud.

Follow these rules exactly. The game app checks them, and the pack can't be played if one is broken:

1. "main" (required) has exactly ${main} questions. Each has 4 to ${RULES.maxBoardAnswers} answers (5 or 6 is ideal).
2. ${sdRule}
3. ${fmRule}
4. "points" is a whole number: how many of the ${RULES.surveySize} people gave that answer. Every answer gets at least 1 point. A question's points add up to ${RULES.surveySize} or less (usually 80 to ${RULES.surveySize}, because rare answers are left off the board).
5. List answers from most to least popular. In every question, the top answer has more points than the second, with no tie for first place.
6. Answer labels are short (1 to 3 words), the way they'd appear on a game board.
7. "aliases" lists 0 to 4 other ways a player might say the same answer, such as synonyms, brand names, or slang. You can skip plurals, capital letters, and words like "a" or "the" because the app already ignores them. Within one question, an alias must not repeat another answer's label or alias.
8. Every question is different. Don't reuse a question in another section.
9. "name" is a short, catchy pack name (80 characters at most). "description" is one sentence. "practice" stays true because these are estimated counts, not a survey you ran.
10. Reply with only the JSON, with no explanation before or after it and no comments inside it.

Use exactly this JSON shape. ${shapeNote}

${JSON.stringify(example, null, 2)}`;
}

/**
 * Pulls the JSON object out of an AI reply: drops ```json fences and any
 * chatter before the first "{" or after the last "}".
 */
export function extractJsonObject(text: string): string {
  const unfenced = text.replace(/```(?:json)?/gi, "");
  const start = unfenced.indexOf("{");
  const end = unfenced.lastIndexOf("}");
  return start >= 0 && end > start ? unfenced.slice(start, end + 1) : text.trim();
}
