import type { ReactNode } from "react";

// The pieces every game's setup screen is built from: numbered steps on the
// left, a summary card on the right.

/** One numbered setup step: a title, a hint, and its choices. */
export function Step({ number, title, hint, children }: { number: number; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 sm:p-6" aria-labelledby={`step-${number}`}>
      <div className="flex items-start gap-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand font-display text-lg font-bold text-on-brand" style={{ boxShadow: "0 3px 0 var(--color-brand-edge)" }} aria-hidden="true">
          {number}
        </span>
        <div>
          <h2 id={`step-${number}`} className="font-display text-xl font-bold">
            {title}
          </h2>
          <p className="text-sm text-muted">{hint}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

/** One line of the setup summary card. */
export function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-display text-xs font-bold tracking-wide uppercase opacity-70">{label}</dt>
      <dd className="mt-0.5 text-pretty">{children}</dd>
    </div>
  );
}
