import type { ReactNode } from "react";

export type ChipTone = "neutral" | "brand" | "accent" | "success" | "strike";

const TONE_CLASS: Record<ChipTone, string> = {
  neutral: "bg-surface-tint text-ink",
  brand: "bg-brand-tint text-brand-edge",
  accent: "bg-accent-tint text-accent-ink",
  success: "bg-success-tint text-success",
  strike: "bg-strike-tint text-strike",
};

interface ChipProps {
  tone?: ChipTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** A small status label ("Built-in", "Live", "Round 2"). Pair the colour with words; colour is never the only signal. */
export function Chip({ tone = "neutral", icon, children, className = "" }: ChipProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-display text-xs font-bold ${TONE_CLASS[tone]} ${className}`}>
      {icon}
      {children}
    </span>
  );
}
