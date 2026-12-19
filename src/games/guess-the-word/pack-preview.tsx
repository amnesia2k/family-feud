import { Chip } from "@/components/ui/chip.tsx";
import { PREVIEW_ITEMS, type PackPreviewProps } from "@/platform/pack-tools.ts";
import type { WordPack } from "./types.ts";

/** Words are short, so a preview shows a few rows of them rather than PREVIEW_ITEMS alone. */
const PREVIEW_WORDS = PREVIEW_ITEMS * 3;

/** A first handful of a word pack. */
export function WordPackPreview({ pack: raw }: PackPreviewProps) {
  // packs.get parsed it with the word format for this game id.
  const pack = raw as WordPack;
  const shown = pack.words.slice(0, PREVIEW_WORDS);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        {shown.length < pack.words.length ? `${shown.length} of its ${pack.words.length} words.` : `All ${pack.words.length} words.`} Playing too? The game deals words in a random order, so
        you may still meet these.
      </p>
      <ul className="flex flex-wrap gap-2" aria-label="Words">
        {shown.map((word, i) => (
          <li key={`${i}-${word}`}>
            <Chip className="!px-3 !py-1 !text-sm">{word}</Chip>
          </li>
        ))}
      </ul>
    </div>
  );
}
