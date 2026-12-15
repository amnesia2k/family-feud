import type { ReactNode } from "react";

const numberFormat = new Intl.NumberFormat("en-GB");

/** A whole number with thousands separators. */
export function formatCount(value: number): string {
  return numberFormat.format(value);
}

/** One big number with its label, for the top of a panel. */
export function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-[var(--radius-control)] border-2 border-line bg-paper p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-display text-3xl font-bold tabular-nums">{value}</dd>
      {note && <dd className="text-xs text-muted">{note}</dd>}
    </div>
  );
}

/** A row of stat tiles. */
export function StatRow({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{children}</dl>;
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
