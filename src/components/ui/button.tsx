import type { ComponentProps, ReactNode } from "react";

export type ButtonVariant = "primary" | "accent" | "secondary" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "btn-primary",
  accent: "btn-accent",
  secondary: "btn-secondary",
  danger: "btn-danger",
  ghost: "btn text-ink hover:bg-surface-tint",
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: "!min-h-10 !px-3 !py-1.5 text-sm",
  md: "",
  // The next step of the show: thumb-sized on a phone (ui-revamp-plan §5).
  lg: "!min-h-14 !px-6 text-lg",
};

/** Class names for a button look, for links and other elements that act like buttons. */
export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", className = "") {
  return `${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${className}`.trim();
}

interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner, blocks clicks and announces the pending label. */
  loading?: boolean;
  /** What the button says while loading ("Saving…"). Defaults to its children. */
  loadingLabel?: ReactNode;
  icon?: ReactNode;
}

/** The app's button: a game piece that presses down (creative plan › Shape and depth). */
export function Button({ variant = "primary", size = "md", loading = false, loadingLabel, icon, className = "", disabled, children, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading ? <span className="ui-spinner" aria-hidden="true" /> : icon}
      {loading ? (loadingLabel ?? children) : children}
    </button>
  );
}
