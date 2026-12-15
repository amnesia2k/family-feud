"use client";

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  /** Shown after the label, e.g. how many packs a game has. */
  count?: number;
}

interface FilterTabsProps<T extends string> {
  /** Names the row for screen readers ("Show packs for"). */
  label: string;
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * A row of pill buttons that narrows a list (all games, or one). Each is a
 * toggle button with `aria-pressed`, so the picked one is announced, and the
 * row scrolls sideways on a narrow phone instead of wrapping into a wall.
 */
export function FilterTabs<T extends string>({ label, options, value, onChange, className = "" }: FilterTabsProps<T>) {
  return (
    <div role="group" aria-label={label} className={`-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 ${className}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={`flex min-h-10 shrink-0 items-center gap-2 rounded-full border-2 px-4 font-display text-sm font-bold whitespace-nowrap transition-colors ${
              on ? "border-brand bg-brand text-on-brand" : "border-line bg-paper text-ink hover:border-brand"
            }`}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${on ? "bg-on-brand/20" : "bg-surface-tint text-muted"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
