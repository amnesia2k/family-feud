import type { ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";

interface EmptyStateProps {
  icon?: string;
  title: string;
  body?: string;
  /** The one thing to do next ("Create a pack"). */
  action?: ReactNode;
}

/** What a list shows when it has nothing yet: say why, and offer the next step. */
export function EmptyState({ icon = "sparkle", title, body, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-panel)] border-2 border-dashed border-line px-6 py-10 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-tint text-brand">
        <SiteIcon name={icon} className="h-7 w-7" />
      </span>
      <h3 className="font-display text-xl font-bold">{title}</h3>
      {body && <p className="max-w-sm text-pretty text-muted">{body}</p>}
      {action}
    </div>
  );
}
