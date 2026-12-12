import type { ReactNode } from "react";
import { CARD_CLASS } from "./console-types.ts";

interface ConsoleStepProps {
  number: number;
  title: string;
  hint?: ReactNode;
  id?: string;
  children?: ReactNode;
}

/** A numbered step card, matching the Survey Says setup screen. */
export function ConsoleStep({ number, title, hint, id, children }: ConsoleStepProps) {
  return (
    <section id={id} className={`${CARD_CLASS} scroll-mt-40`} aria-labelledby={`console-step-${number}`}>
      <div className="flex items-start gap-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand font-display text-lg font-bold text-on-brand" style={{ boxShadow: "0 3px 0 var(--color-brand-edge)" }} aria-hidden="true">
          {number}
        </span>
        <div className="min-w-0">
          <h2 id={`console-step-${number}`} className="font-display text-xl font-bold">
            {title}
          </h2>
          {hint && <p className="text-sm text-muted">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}
