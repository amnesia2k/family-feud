import { z } from "zod";
import type { PackFormat } from "../../platform/game-plugin.ts";
import { COMFORTABLE_WORDS, DESCRIPTION_MAX, MAX_WORDS, MIN_WORDS, NAME_MAX, WORD_MAX, type WordPack, type WordPackDetail, type WordPackIssue } from "./types.ts";

// A word pack is a name and a list of words or phrases to describe or act
// out. Drafts may be short; validateWordPack says what stops play.

export const wordPackSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(NAME_MAX),
  description: z.string().max(DESCRIPTION_MAX).default(""),
  words: z.array(z.string().trim().min(1).max(WORD_MAX)).max(MAX_WORDS),
});

/** Parses unknown JSON into a pack. Returns the first few problems instead of throwing. */
export function parseWordPack(input: unknown): { pack: WordPack } | { error: string } {
  const result = wordPackSchema.safeParse(input);
  if (!result.success) {
    const first = result.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join(".") || "pack"}: ${i.message}`)
      .join("; ");
    return { error: first };
  }
  return { pack: result.data };
}

export function validateWordPack(pack: WordPack): WordPackIssue[] {
  const issues: WordPackIssue[] = [];
  const count = new Set(pack.words.map(wordKey)).size;
  if (count < MIN_WORDS) issues.push({ level: "error", message: `Add at least ${MIN_WORDS} different words (${count} so far).` });
  else if (count < COMFORTABLE_WORDS) issues.push({ level: "warning", message: `${count} words may run out in a long game. ${COMFORTABLE_WORDS} or more is comfortable.` });
  const repeats = repeatedWords(pack.words);
  if (repeats.length > 0) issues.push({ level: "warning", message: `Listed twice (plays once): ${repeats.slice(0, 5).join(", ")}${repeats.length > 5 ? "…" : ""}.` });
  return issues;
}

export function isWordPackPlayable(pack: WordPack): boolean {
  return validateWordPack(pack).every((i) => i.level !== "error");
}

export function blankWordPack(): WordPack {
  return { id: "new", name: "New word pack", description: "", words: [] };
}

/**
 * Fills the gaps hand-written or AI-written JSON usually has: a missing name,
 * words under another key ("prompts", "cards"), blank or padded entries, and
 * words longer than the limit (cut, so one long line doesn't sink the import).
 */
export function fillWordImportDefaults(input: unknown): unknown {
  if (!isRecord(input)) return input;
  const raw = input.words ?? input.prompts ?? input.cards ?? [];
  const words = Array.isArray(raw)
    ? raw
        .map((w: unknown) => (typeof w === "string" ? w.trim().slice(0, WORD_MAX) : w))
        .filter((w: unknown) => w !== "")
        .slice(0, MAX_WORDS)
    : raw;
  const name = typeof input.name === "string" && input.name.trim() ? input.name : "Imported words";
  // The words now live under "words"; don't carry a second copy along.
  const rest = Object.fromEntries(Object.entries(input).filter(([key]) => key !== "prompts" && key !== "cards"));
  return { ...rest, name, words };
}

export function wordPackDetail(pack: WordPack): WordPackDetail {
  return { words: new Set(pack.words.map(wordKey)).size };
}

export function wordPackFormat(builtIn: Record<string, WordPack>): PackFormat<WordPack, WordPackDetail> {
  return {
    builtIn,
    parse: parseWordPack,
    isPlayable: isWordPackPlayable,
    blank: blankWordPack,
    validate: validateWordPack,
    importDefaults: fillWordImportDefaults,
    name: (pack) => pack.name,
    withId: (pack, id) => ({ ...pack, id }),
    detail: wordPackDetail,
  };
}

function wordKey(word: string): string {
  return word.trim().toLowerCase();
}

function repeatedWords(words: string[]): string[] {
  const seen = new Set<string>();
  const repeats = new Set<string>();
  for (const w of words) {
    const key = wordKey(w);
    if (seen.has(key)) repeats.add(w.trim());
    seen.add(key);
  }
  return [...repeats];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
