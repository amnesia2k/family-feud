import { Chip } from "@/components/ui/chip.tsx";
import { PREVIEW_ITEMS, type PackPreviewProps } from "@/platform/pack-tools.ts";
import type { Pack } from "./types.ts";

/** The first main-game questions of a Survey Says pack, answers from most to fewest people. */
export function SurveySaysPackPreview({ pack: raw }: PackPreviewProps) {
  // packs.get parsed it with Survey Says' format for this game id.
  const pack = raw as Pack;
  const shown = pack.main.slice(0, PREVIEW_ITEMS);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        {shown.length < pack.main.length ? `The first ${shown.length} of ${pack.main.length} main-game questions.` : `All ${pack.main.length} main-game questions.`} Sudden Death has{" "}
        {pack.suddenDeath.length}, Fast Money {pack.fastMoney.length}.
        {pack.practice && " The counts are practice counts, not a real survey."}
      </p>
      <ol className="flex flex-col gap-3">
        {shown.map((q, i) => (
          <li key={q.id} className="rounded-[var(--radius-control)] border-2 border-line bg-paper p-4">
            <p className="font-display font-bold">
              <span className="text-muted">{i + 1}.</span> {q.prompt}
            </p>
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Answers">
              {[...q.answers]
                .sort((a, b) => b.points - a.points)
                .map((a) => (
                  <li key={a.id}>
                    <Chip>
                      {a.label} <span className="tabular text-muted">{a.points}</span>
                    </Chip>
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
