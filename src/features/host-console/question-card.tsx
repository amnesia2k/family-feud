import type { ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";
import { Chip, type ChipTone } from "@/components/ui/chip.tsx";
import { CARD_CLASS, EYEBROW_CLASS, type Run } from "./console-types.ts";

export interface QuestionBadge {
  text: string;
  tone: ChipTone;
}

/** The question the host reads aloud, with its answers (children) underneath. */
export function QuestionCard({ label, text, badge, children }: { label?: string; text: string; badge?: QuestionBadge; children?: ReactNode }) {
  return (
    <section className={CARD_CLASS}>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {label ? <div className={EYEBROW_CLASS}>{label}</div> : <span />}
          {badge && <Chip tone={badge.tone}>{badge.text}</Chip>}
        </div>
        <h2 className="font-display text-2xl leading-tight font-bold text-balance sm:text-[28px]">{text}</h2>
      </div>
      {children}
    </section>
  );
}

export function promptBadge(shown: boolean): QuestionBadge {
  return shown ? { text: "On the TV", tone: "brand" } : { text: "Hidden on TV", tone: "accent" };
}

/** Shows or hides the face-off question on the TV. Phones never show it during a face-off. */
export function PromptToggle({ shown, run }: { shown: boolean; run: Run }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] bg-surface-tint px-3 py-2 text-sm">
      <span className="flex items-center gap-2 text-muted">
        <SiteIcon name={shown ? "eye" : "eye-off"} className="h-4 w-4 shrink-0" />
        {shown ? "Players can read the question on the TV." : "Hidden on the TV until you have read it aloud."}
      </span>
      <button type="button" className="pill !min-h-10" onClick={() => run({ type: "showQuestion", visible: !shown })}>
        <SiteIcon name="tv" /> {shown ? "Hide from TV" : "Show on TV"}
      </button>
    </div>
  );
}
