"use client";

import { buttonClass } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";

/**
 * The room runs a game this tab's build doesn't have yet (the site updated
 * while it was open). A reload fetches the new build.
 */
export function UnknownGame() {
  return (
    <PhoneShell>
      <div className="flex flex-col items-center gap-4 text-center" role="alert">
        <h1 className="font-display text-3xl leading-tight font-bold">Update needed</h1>
        <p className="text-muted">This room runs a game this page doesn&apos;t know yet. Reload to get the latest version.</p>
        <button type="button" className={buttonClass("primary", "lg", "w-full")} onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    </PhoneShell>
  );
}
