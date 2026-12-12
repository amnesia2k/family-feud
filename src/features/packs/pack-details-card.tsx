import type { Pack } from "@/games/survey-says/types.ts";

interface PackDetailsCardProps {
  pack: Pack;
  readOnly: boolean;
  onChange: (fn: (p: Pack) => Pack) => void;
}

/** Name, description and the "practice counts" flag. */
export function PackDetailsCard({ pack, readOnly, onChange }: PackDetailsCardProps) {
  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5 sm:p-6" aria-labelledby="pack-details">
      <h2 id="pack-details" className="font-display text-xl font-bold">
        Pack details
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="label" htmlFor="pname">
            Pack name
          </label>
          <input id="pname" className="input text-lg font-semibold" value={pack.name} disabled={readOnly} onChange={(e) => onChange((p) => ({ ...p, name: e.target.value }))} />
        </div>
        <div className="flex flex-col gap-1">
          <label className="label" htmlFor="pdesc">
            Description
          </label>
          <input id="pdesc" className="input" value={pack.description} disabled={readOnly} onChange={(e) => onChange((p) => ({ ...p, description: e.target.value }))} />
        </div>
      </div>
      <label className="flex min-h-12 items-start gap-3 rounded-[var(--radius-control)] bg-surface-tint p-3">
        <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-brand" checked={pack.practice} disabled={readOnly} onChange={(e) => onChange((p) => ({ ...p, practice: e.target.checked }))} />
        <span className="text-sm">
          <strong>Practice counts.</strong> The numbers were made up for rehearsal, not collected from a survey. The moderator sees this label so nobody mistakes them for real results.
        </span>
      </label>
    </section>
  );
}
