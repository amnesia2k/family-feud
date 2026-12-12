import Link from "next/link";
import type { ReactNode } from "react";
import { PartyDeckLogo } from "@/features/marketing/partydeck-logo.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

interface PhoneShellProps {
  children: ReactNode;
  /** A small line above the card, such as the room code. */
  eyebrow?: ReactNode;
}

/**
 * The guest's screens before and around play (join, name your team, errors):
 * the game-night table with the logo and light/dark switch on top, and one
 * card in the middle holding the one thing to do. Sized for a phone held in
 * one hand; on a laptop it stays a phone-width column.
 */
export function PhoneShell({ children, eyebrow }: PhoneShellProps) {
  return (
    <main className="felt-table flex min-h-dvh flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link href="/" className="rounded-xl" aria-label="PartyDeck home">
          <PartyDeckLogo />
        </Link>
        <ModeToggle />
      </header>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-3 py-6">
        {eyebrow && <div className="flex justify-center">{eyebrow}</div>}
        <div className="rounded-[var(--radius-sheet)] border-2 border-line bg-paper px-5 py-7 sm:px-7" style={{ boxShadow: "0 var(--piece-edge) 0 var(--color-line)" }}>
          {children}
        </div>
      </div>
    </main>
  );
}
