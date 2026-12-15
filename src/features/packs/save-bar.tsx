import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";
import type { SaveState } from "./use-pack-draft.ts";

interface SaveBarProps {
  save: SaveState;
  dirty: boolean;
  /** Errors that block play. */
  errorCount: number;
  onSave: () => void;
  /** The pack doesn't exist yet: Save draft creates it as a draft, and Create pack finishes it. */
  isNew?: boolean;
  onCreate?: () => void;
}

const plural = (n: number) => `${n} issue${n === 1 ? "" : "s"}`;

/** Where the draft stands, in words, with the save button always in reach. */
function SaveStatus({ save, errorCount, isNew }: Pick<SaveBarProps, "save" | "errorCount" | "isNew">) {
  if (isNew && (save.kind === "idle" || save.kind === "dirty")) {
    return <span className="text-ink">● Not created yet{errorCount ? ` · fix ${plural(errorCount)} to create it, or save a draft` : ""}</span>;
  }
  switch (save.kind) {
    case "saving":
      return <span className="text-muted">Saving…</span>;
    case "error":
      return <span className="text-strike">✕ Not saved: {save.message}</span>;
    case "saved":
      return save.playable ? <span className="text-success">✓ Saved. Ready to play.</span> : <span className="text-muted">✓ Draft saved. Fix {plural(errorCount)} before playing.</span>;
    case "dirty":
      return <span className="text-ink">● Unsaved changes{errorCount ? ` · ${plural(errorCount)}` : ""}</span>;
    default:
      return errorCount ? <span className="text-muted">{plural(errorCount)} before this pack is playable</span> : <span className="text-success">✓ Playable</span>;
  }
}

export function SaveBar({ save, dirty, errorCount, onSave, isNew = false, onCreate }: SaveBarProps) {
  const saving = save.kind === "saving";
  return (
    <div className="safe-bottom sticky bottom-3 z-20 rounded-[var(--radius-sheet)] border-2 border-line bg-paper px-4 pt-3" style={{ boxShadow: "0 6px 0 var(--color-line)" }}>
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm font-semibold" role="status" aria-live="polite">
          <SaveStatus save={save} errorCount={errorCount} isNew={isNew} />
        </p>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <Button variant={isNew ? "secondary" : "primary"} disabled={!dirty || saving} loading={saving && !isNew} loadingLabel="Saving…" onClick={onSave} icon={<SiteIcon name="check" className="h-5 w-5" />}>
            Save draft
          </Button>
          {isNew && onCreate && (
            <Button disabled={errorCount > 0 || saving} loading={saving} loadingLabel="Creating…" onClick={onCreate} icon={<SiteIcon name="plus" className="h-5 w-5" />}>
              Create pack
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
