import { SiteIcon } from "@/components/site-icon";
import { Chip } from "@/components/ui/chip.tsx";
import { PREVIEW_ITEMS, type PackPreviewProps } from "@/platform/pack-tools.ts";
import type { QuizPack, QuizQuestion } from "./types.ts";

/** The first questions of a quiz pack, each with its options and the right ones marked. */
export function QuizPackPreview({ pack: raw }: PackPreviewProps) {
  // packs.get parsed it with the quiz format for this game id.
  const pack = raw as QuizPack;
  const shown = pack.questions.slice(0, PREVIEW_ITEMS);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{shown.length < pack.questions.length ? `The first ${shown.length} of ${pack.questions.length} questions.` : `All ${pack.questions.length} questions.`}</p>
      <ol className="flex flex-col gap-3">
        {shown.map((q, i) => (
          <li key={q.id} className="rounded-[var(--radius-control)] border-2 border-line bg-paper p-4">
            <QuestionTags question={q} />
            <p className="font-display font-bold">
              <span className="text-muted">{i + 1}.</span> {q.prompt}
            </p>
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {q.options.map((option, o) => {
                const right = q.answers.includes(o);
                // A picture answer may have no text; say so rather than show a blank row.
                const label = option.trim() || (q.optionImages?.[o] ? "(a picture)" : "(blank)");
                return (
                  <li
                    key={o}
                    className={`flex items-center gap-2 rounded-[var(--radius-control)] border-2 px-3 py-1.5 text-sm ${right ? "border-success bg-success-tint font-bold" : "border-line"}`}
                  >
                    {right && <SiteIcon name="check" className="h-4 w-4 shrink-0 text-success" />}
                    <span className="min-w-0">{label}</span>
                    {right && <span className="sr-only">(right answer)</span>}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Category, a picture, and double or no points: what makes this question different. */
function QuestionTags({ question: q }: { question: QuizQuestion }) {
  const tags = [q.category, q.image && "Picture", q.points === "double" && "Double points", q.points === "none" && "No points"].filter((t): t is string => Boolean(t));
  if (tags.length === 0) return null;
  return (
    <p className="mb-1.5 flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <Chip key={t} tone="brand">
          {t}
        </Chip>
      ))}
    </p>
  );
}
