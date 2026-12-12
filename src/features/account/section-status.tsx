/** The outcome of a section's last save: a short confirmation or an error. */
export type Status = { ok: boolean; message: string } | null;

export function SectionStatus({ status }: { status: Status }) {
  if (!status) return null;
  return (
    <p role={status.ok ? "status" : "alert"} className={status.ok ? "alert-info" : "alert-error"}>
      {status.message}
    </p>
  );
}
