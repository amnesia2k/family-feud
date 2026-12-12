import { RULE_PRESETS, RULES } from "./rules.ts";
import { SECTION_REQUIREMENTS } from "./pack.ts";

// The copy-paste prompt the packs page offers for building a pack with any AI
// chat assistant. Every rule it states mirrors a check in validatePack, so a
// reply that follows it imports as a playable pack.

/** Main questions the prompt asks for (a host decision: a full pack is ten). */
const AI_MAIN_QUESTIONS = 10;

/** Section sizes the prompt asks for. Main and Fast Money are fixed by the rules. */
export const AI_PACK_SIZES = {
  // Ten, so one pack covers every preset (the longest plays 5 rounds) with
  // spares to swap in or play again; extras go unused. Never below the longest preset.
  main: Math.max(AI_MAIN_QUESTIONS, ...RULE_PRESETS.map((p) => p.rules.multipliers.length)),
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
        { label: "Butter", points: 37, aliases: ["margarine"] },
        { label: "Jam", points: 22, aliases: ["jelly", "preserves"] },
        { label: "Peanut butter", points: 13, aliases: ["pb"] },
        { label: "Avocado", points: 9, aliases: ["guacamole"] },
        { label: "Eggs", points: 7, aliases: ["egg"] },
        { label: "Honey", points: 5, aliases: [] },
        { label: "Cheese", points: 4, aliases: [] },
        { label: "Nutella", points: 3, aliases: ["chocolate spread"] },
      ],
    },
  ],
  suddenDeath: [
    {
      prompt: "Name a breakfast drink.",
      answers: [
        { label: "Coffee", points: 48, aliases: ["espresso", "latte"] },
        { label: "Orange juice", points: 22, aliases: ["oj", "juice"] },
        { label: "Tea", points: 12, aliases: [] },
        { label: "Milk", points: 7, aliases: [] },
        { label: "Water", points: 5, aliases: [] },
        { label: "Smoothie", points: 3, aliases: ["shake"] },
        { label: "Hot chocolate", points: 2, aliases: ["cocoa"] },
        { label: "Apple juice", points: 1, aliases: [] },
      ],
    },
  ],
  fastMoney: [
    {
      prompt: "Name a breakfast cereal.",
      answers: [
        { label: "Corn flakes", points: 36, aliases: ["cornflakes"] },
        { label: "Cheerios", points: 19, aliases: [] },
        { label: "Granola", points: 13, aliases: ["muesli"] },
        { label: "Frosted flakes", points: 11, aliases: ["frosties"] },
        { label: "Oatmeal", points: 8, aliases: ["oats", "porridge"] },
        { label: "Rice Krispies", points: 6, aliases: [] },
        { label: "Froot Loops", points: 4, aliases: ["fruit loops"] },
        { label: "Bran flakes", points: 3, aliases: ["bran"] },
      ],
    },
  ],
};

type ExampleQuestion = (typeof AI_PACK_EXAMPLE)["main"][number];

/** Pretty-prints the example with one answer per line, so the prompt stays short. */
function formatExample(pack: { name: string; description: string; practice: boolean; main: ExampleQuestion[]; suddenDeath: ExampleQuestion[]; fastMoney: ExampleQuestion[] }): string {
  const answer = (a: ExampleQuestion["answers"][number]) =>
    `        { "label": ${JSON.stringify(a.label)}, "points": ${a.points}, "aliases": [${a.aliases.map((x) => JSON.stringify(x)).join(", ")}] }`;
  const question = (q: ExampleQuestion) => `    {\n      "prompt": ${JSON.stringify(q.prompt)},\n      "answers": [\n${q.answers.map(answer).join(",\n")}\n      ]\n    }`;
  const section = (list: ExampleQuestion[]) => (list.length === 0 ? "[]" : `[\n${list.map(question).join(",\n")}\n  ]`);
  return `{
  "name": ${JSON.stringify(pack.name)},
  "description": ${JSON.stringify(pack.description)},
  "practice": ${pack.practice},
  "main": ${section(pack.main)},
  "suddenDeath": ${section(pack.suddenDeath)},
  "fastMoney": ${section(pack.fastMoney)}
}`;
}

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
  const A = RULES.maxAnswers;
  const minA = RULES.minAnswers;
  const example = {
    ...AI_PACK_EXAMPLE,
    suddenDeath: withSd ? AI_PACK_EXAMPLE.suddenDeath : [],
    fastMoney: withFm ? AI_PACK_EXAMPLE.fastMoney : [],
  };
  const sdRule = withSd
    ? `"suddenDeath" (optional tie-breakers) has exactly ${suddenDeath} questions. Players only try to guess the No. 1 answer here, so pick questions with one clear favourite.`
    : `"suddenDeath" is optional and NOT wanted: leave it as an empty list [].`;
  const fmRule = withFm
    ? `"fastMoney" (optional bonus round) has exactly ${fastMoney} questions. Players have seconds to answer, so keep these quick and simple.`
    : `"fastMoney" is optional and NOT wanted: leave it as an empty list [].`;
  const extras = [withSd && "suddenDeath", withFm && "fastMoney"].filter(Boolean);
  const shapeNote = extras.length
    ? `The example has one question per section, each with ${A} answers; yours needs the full question counts above.`
    : `The example has one main question with ${A} answers; yours needs all ${main} questions.`;

  return `Create a question pack for Survey Says, a team survey game in the style of TV's Family Feud ("We surveyed 100 people...").

RESPONSE FORMAT: Always reply in JSON, and only JSON. Your whole reply must be one valid JSON object in the shape shown at the end. No text, headings, notes or code fences around it.

TOPICS: ${topics}
${notes ? `AUDIENCE AND NOTES: ${notes}\n` : ""}
Write survey questions about these topics, each with the most popular answers 100 people would give. Use real published survey results where you know them. Otherwise, estimate realistically how ${RULES.surveySize} ordinary people would answer. Questions should be fun, clear, and easy to understand when read aloud.

Follow these rules exactly. The game app checks them, and the pack can't be played if one is broken:

1. Every question, in every section, has ${minA} to ${A} answers. Give ${A} whenever ${A} sensible answers exist; use fewer only when a question truly has fewer common answers. Never more than ${A}.
2. "main" (required) has exactly ${main} questions.
3. ${sdRule}
4. ${fmRule}
5. "points" is a whole number: how many of the ${RULES.surveySize} people gave that answer. Every answer gets at least 1 point. In every question, the answers' points add up to exactly ${RULES.surveySize}: not ${RULES.surveySize - 1}, not ${RULES.surveySize + 1}. Check the sum for each question before you reply.
6. List answers from most to least popular. In every question, the top answer has more points than the second, with no tie for first place.
7. Answer labels are short (1 to 3 words), the way they'd appear on a game board.
8. "aliases" lists 0 to 4 other ways a player might say the same answer, such as synonyms, brand names, or slang. You can skip plurals, capital letters, and words like "a" or "the" because the app already ignores them. Within one question, an alias must not repeat another answer's label or alias.
9. Every question is different. Don't reuse a question in another section.
10. "name" is a short, catchy pack name (80 characters at most). "description" is one sentence. "practice" stays true because these are estimated counts, not a survey you ran.
11. Your response is always JSON: one valid JSON object and nothing else. No explanation before or after it, no comments inside it, no trailing commas. Use straight double quotes (") for every key and text value. If you need to ask or say something, don't: make your best choice and still reply with the JSON.

Use exactly this JSON shape. ${shapeNote}

${formatExample(example)}`;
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
