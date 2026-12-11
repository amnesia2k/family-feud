/** One Clerk error message under a field or at the top of a form. */
export function FieldError({ error }: { error?: { message: string; longMessage?: string } | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-1 text-sm font-medium text-strike">
      {error.longMessage ?? error.message}
    </p>
  );
}

/** Errors Clerk could not tie to a field (rate limits, network, bot checks). */
export function GlobalErrors({ errors }: { errors: { message: string; longMessage?: string }[] | null }) {
  if (!errors?.length) return null;
  return (
    <div role="alert" className="alert-error">
      {errors.map((e) => e.longMessage ?? e.message).join(" ")}
    </div>
  );
}
