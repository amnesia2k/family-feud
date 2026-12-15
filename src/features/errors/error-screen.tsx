"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/button.tsx";
import { ErrorPanel } from "@/components/ui/state-panels.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

/** A whole-page frame for the error and not-found screens: centred panel, a way home, the mode toggle. */
export function ErrorScreen({ title, body, onRetry }: { title: string; body: string; onRetry?: () => void }) {
  return (
    <main className="relative grid min-h-dvh place-items-center bg-surface px-4 py-16 text-ink">
      <ModeToggle className="absolute top-4 right-4" />
      <div className="w-full max-w-md">
        <ErrorPanel
          title={title}
          body={body}
          onRetry={onRetry}
          action={
            <Link href="/" className={buttonClass(onRetry ? "secondary" : "primary")}>
              Go home
            </Link>
          }
        />
      </div>
    </main>
  );
}
