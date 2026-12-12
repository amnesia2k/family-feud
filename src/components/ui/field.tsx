import type { ReactNode } from "react";

interface FieldProps {
  /** The input's id; the label points at it. */
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

/** IDs for an input's aria-describedby, matching what Field renders. */
export function fieldDescribedBy(id: string, { hint, error }: { hint?: string; error?: string }) {
  // Field shows the hint only while there is no error, so point at whichever is on screen.
  if (error) return `${id}-error`;
  return hint ? `${id}-hint` : undefined;
}

/**
 * A label, the input (children), a hint and an error. Form-level problems still
 * go to a toast (every message is a toast); an inline error is for a field that
 * must stay marked while the host fixes it. Give the input
 * `aria-describedby={fieldDescribedBy(id, { hint, error })}` and `aria-invalid`.
 */
export function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-semibold text-strike">
          {error}
        </p>
      )}
    </div>
  );
}
