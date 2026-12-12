import type { ReactNode } from "react";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE, type TeamSlot } from "@/components/ui/team-palette.ts";

interface RuleSectionProps {
  id: string;
  /** Step number in the order of play; missing for reference sections. */
  number?: number;
  title: string;
  /** Which team colour and shape marks the section. */
  slot: TeamSlot;
  children: ReactNode;
}

/** One chapter of the guide: a card with its step number, or its team shape when it isn't a step. */
export function RuleSection({ id, number, title, slot, children }: RuleSectionProps) {
  const team = TEAM_STYLE[slot];
  return (
    <section id={id} className="scroll-mt-6 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-6 sm:p-8" style={{ boxShadow: "0 6px 0 var(--color-line)" }} aria-labelledby={`${id}-title`}>
      <div className="mb-5 flex items-center gap-4">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full font-display text-2xl font-bold ${team.fill}`} style={{ boxShadow: `0 3px 0 ${team.edge}` }} aria-hidden="true">
          {number ?? <TeamShape shape={team.shape} className="h-6 w-6" />}
        </span>
        <h2 id={`${id}-title`} className="font-display text-3xl leading-tight font-bold text-balance">
          {number !== undefined && <span className="sr-only">Step {number}: </span>}
          {title}
        </h2>
      </div>
      <div className="flex flex-col gap-5 text-[17px] leading-relaxed text-pretty">{children}</div>
    </section>
  );
}

/** A numbered list with round counters, for things that happen in order. */
export function Steps({ children }: { children: ReactNode }) {
  return (
    <ol className="flex flex-col gap-3 [counter-reset:rule-step] [&>li]:relative [&>li]:min-h-8 [&>li]:pl-12 [&>li]:[counter-increment:rule-step] [&>li]:before:absolute [&>li]:before:top-0 [&>li]:before:left-0 [&>li]:before:grid [&>li]:before:h-8 [&>li]:before:w-8 [&>li]:before:place-items-center [&>li]:before:rounded-full [&>li]:before:bg-brand-tint [&>li]:before:font-display [&>li]:before:text-sm [&>li]:before:font-bold [&>li]:before:text-brand-edge [&>li]:before:content-[counter(rule-step)]">
      {children}
    </ol>
  );
}

/** A plain list of rules that don't happen in order. */
export function Bullets({ children }: { children: ReactNode }) {
  return (
    <ul className="flex flex-col gap-3 [&>li]:relative [&>li]:pl-7 [&>li]:before:absolute [&>li]:before:top-[0.6em] [&>li]:before:left-1 [&>li]:before:h-2.5 [&>li]:before:w-2.5 [&>li]:before:rotate-45 [&>li]:before:rounded-[2px] [&>li]:before:bg-accent [&>li]:before:content-['']">
      {children}
    </ul>
  );
}

/** A side note: defaults, edge cases and moderator tips. */
export function Note({ children }: { children: ReactNode }) {
  return <p className="rounded-[var(--radius-panel)] border-2 border-accent-soft bg-accent-wash p-4 text-sm leading-relaxed">{children}</p>;
}

/** A small reference table; the first cell of each row is its header. */
export function RuleTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-panel)] border-2 border-line">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface-tint">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-display font-bold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="border-t-2 border-line align-top">
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="px-4 py-3 font-display font-bold whitespace-nowrap">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="px-4 py-3 tabular">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
