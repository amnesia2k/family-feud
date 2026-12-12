import Link from "next/link";
import type { ReactNode } from "react";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import { PartyDeckLogo } from "@/features/marketing/partydeck-logo.tsx";
import { AuthArt } from "./auth-art.tsx";

interface AuthLayoutProps {
  /** The left panel's headline, in the host's voice. */
  headline: string;
  /** One line under it. */
  tagline: string;
  children: ReactNode;
}

const PROMISES = ["Guests join with a QR code: no app, no sign-ups", "Run the whole show from your phone", "Your own question packs, saved to your account"];

/**
 * Split screen for the host's account pages: the game-night picture on the
 * left (hidden on phones, where the form needs the room), the form on the right.
 */
export function AuthLayout({ headline, tagline, children }: AuthLayoutProps) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <aside className="relative hidden flex-col overflow-hidden bg-brand p-10 text-on-brand lg:flex xl:p-14">
        <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: "radial-gradient(currentColor 1.2px, transparent 1.6px)", backgroundSize: "24px 24px" }} aria-hidden="true" />
        <Link href="/" className="relative w-fit rounded-xl" aria-label="PartyDeck home">
          <PartyDeckLogo className="[&_.fill-brand]:fill-paper [&_.fill-on-brand]:fill-brand" />
        </Link>
        <div className="relative my-auto py-6">
          <AuthArt />
        </div>
        <div className="relative max-w-lg">
          <h2 className="font-display text-4xl leading-tight font-bold text-balance xl:text-5xl">{headline}</h2>
          <p className="mt-3 text-lg text-pretty opacity-90">{tagline}</p>
          <ul className="mt-6 flex flex-col gap-2">
            {PROMISES.map((p) => (
              <li key={p} className="flex items-center gap-3 font-semibold">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-on-brand/20 text-sm" aria-hidden="true">
                  ✓
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="felt-table flex flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="rounded-xl lg:invisible" aria-label="PartyDeck home">
            <PartyDeckLogo />
          </Link>
          <ModeToggle />
        </div>
        <div className="auth-split-form mx-auto flex w-full max-w-lg flex-1 flex-col justify-center py-10">{children}</div>
        <p className="text-center text-sm text-muted">
          Here to play, not host?{" "}
          <Link href="/join" className="font-semibold text-brand underline-offset-2 hover:underline">
            Join a game with a code
          </Link>
        </p>
      </section>
    </main>
  );
}
