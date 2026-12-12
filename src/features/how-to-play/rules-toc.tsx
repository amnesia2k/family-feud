import { RULE_CHAPTERS } from "./rules-guide.tsx";

/** Jump links to each chapter. Sticks beside the guide on wide screens. */
export function RulesToc() {
  return (
    <nav className="rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-4 lg:sticky lg:top-6" aria-label="Rules chapters">
      <p className="px-2 pb-2 font-display text-sm font-bold tracking-wide text-muted uppercase">On this page</p>
      <ol className="flex flex-wrap gap-1 lg:flex-col">
        {RULE_CHAPTERS.map(({ id, label, step }) => (
          <li key={id}>
            <a href={`#${id}`} className="flex items-center gap-2 rounded-[var(--radius-control)] px-2 py-1.5 font-display font-semibold text-ink/80 hover:bg-surface-tint hover:text-ink">
              <span className="w-5 text-right text-sm text-muted tabular" aria-hidden="true">
                {step ?? "·"}
              </span>
              {label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
