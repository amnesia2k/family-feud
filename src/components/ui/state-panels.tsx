"use client";

import type { ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";

// The three states every data screen has besides "here it is": still loading
// (SkeletonGrid, or LoadingScreen for a whole page), nothing yet (EmptyState
// in empty-state.tsx) and failed (ErrorPanel). One look for each, so a page
// never invents its own.

interface SkeletonGridProps {
  /** How many placeholder cards to show. */
  count?: number;
  /** Grid columns and gap, matching the real list it stands in for. */
  gridClassName?: string;
  /** Height and corner radius of one card, matching the real card. */
  itemClassName?: string;
  /** Read out to screen readers while waiting, e.g. "Loading your rooms". */
  label?: string;
}

/** Placeholder cards the shape of the list that's on its way, so nothing jumps when it arrives. */
export function SkeletonGrid({ count = 3, gridClassName = "grid gap-3 sm:grid-cols-2", itemClassName = "h-24 rounded-[var(--radius-control)]", label = "Loading" }: SkeletonGridProps) {
  return (
    <div className={gridClassName} role="status" aria-busy="true" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`animate-pulse bg-surface-tint motion-reduce:animate-none ${itemClassName}`} />
      ))}
    </div>
  );
}

interface ErrorPanelProps {
  title?: string;
  /** What happened and what the person can do, in plain words. Never a stack trace or raw server message. */
  body?: string;
  /** Shows a "Try again" button that calls this. */
  onRetry?: () => void;
  /** Any other way out (a link home). */
  action?: ReactNode;
}

/** What a screen shows when its data couldn't load: say so kindly, and offer a way forward. */
export function ErrorPanel({ title = "Something went wrong", body = "Check your connection and try again.", onRetry, action }: ErrorPanelProps) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-[var(--radius-panel)] border-2 border-line bg-paper px-6 py-10 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-strike-tint text-strike">
        <SiteIcon name="alert" className="h-7 w-7" />
      </span>
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <p className="max-w-sm text-pretty text-muted">{body}</p>
      {(onRetry || action) && (
        <div className="flex flex-wrap justify-center gap-2">
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
          {action}
        </div>
      )}
    </div>
  );
}
