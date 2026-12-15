import type { ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";

const numberFormat = new Intl.NumberFormat("en-GB");

/** A whole number with thousands separators. */
export function formatCount(value: number): string {
  return numberFormat.format(value);
}

/** One big number with its label and icon, for the top of a section. */
export function StatTile({ label, value, note, icon }: { label: string; value: string; note?: string; icon?: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-panel)] border-2 border-line bg-paper p-5 shadow-[0_4px_0_var(--color-line)]">
      <dt className="flex items-center gap-2 text-sm font-semibold text-muted">
        {icon && (
          <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-tint text-brand [&_svg]:h-4 [&_svg]:w-4">
            <SiteIcon name={icon} />
          </span>
        )}
        {label}
      </dt>
      <dd className="font-display text-4xl font-bold tabular-nums">{value}</dd>
      {note && <dd className="text-sm text-muted">{note}</dd>}
    </div>
  );
}

/** A row of stat tiles. */
export function StatRow({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">{children}</dl>;
}

/** "just now", "5 min ago", "3 h ago", "2 days ago". */
export function formatAgo(at: number, now: number): string {
  const minutes = Math.max(0, Math.round((now - at) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

/**
 * A small column chart of one count per day, oldest on the left, with the
 * day and value in each bar's tooltip and label. The table under it carries
 * the exact numbers, so this stays a glance.
 */
export function DailyBars({ label, days, values }: { label: string; days: string[]; values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-semibold text-muted">{label}</figcaption>
      <div className="flex h-32 items-end gap-1.5 border-b-2 border-line" role="list">
        {values.map((value, i) => (
          <div key={days[i]} role="listitem" aria-label={`${days[i]}: ${value}`} title={`${days[i]}: ${value}`} className="flex h-full min-w-0 flex-1 flex-col justify-end">
            <div className="rounded-t-md bg-brand" style={{ height: `${value === 0 ? 2 : Math.max(6, (value / max) * 100)}%`, opacity: value === 0 ? 0.25 : 1 }} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted">
        <span>{days[0]}</span>
        <span>{days.at(-1)}</span>
      </div>
    </figure>
  );
}

/** A titled panel of the dashboard. */
export function AdminPanel({ id, title, subtitle, action, children }: { id: string; title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="panel flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="panel-heading">
            {title}
          </h2>
          {subtitle && <p className="text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/**
 * A plain data table that scrolls sideways on a phone instead of squashing.
 * Columns from `numbersFrom` on are numbers: right-aligned, even digits.
 */
export function DataTable({ caption, head, rows, numbersFrom = 1 }: { caption: string; head: string[]; rows: ReactNode[][]; numbersFrom?: number }) {
  return (
    <div className="scroll-area overflow-x-auto">
      <table className="w-full min-w-max text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-line text-muted">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`py-2 pr-4 font-semibold ${i >= numbersFrom ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, r) => (
            <tr key={r} className="border-b border-line last:border-b-0">
              {cells.map((cell, i) => (
                <td key={i} className={`py-2 pr-4 ${i >= numbersFrom ? "text-right tabular-nums" : ""}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "12 min", "1 h 5 min": how long ago `since` was. */
export function formatAge(since: number, now: number): string {
  const minutes = Math.max(0, Math.round((now - since) / 60_000));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
