import Link from "next/link";
import { buttonClass } from "@/components/ui/button.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import { PartyDeckLogo } from "./partydeck-logo.tsx";

const LINKS = [
  ["/#games", "Games"],
  ["/#how-it-works", "How it works"],
  ["/how-to-play", "How to play"],
] as const;

/** Top bar of the public pages: logo, a few links, join and host. */
export function SiteNav() {
  return (
    <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center gap-3 px-5 py-5 sm:gap-4 sm:px-8">
      <Link href="/" aria-label="PartyDeck home">
        <PartyDeckLogo wordClassName="max-[359px]:sr-only" />
      </Link>
      <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="rounded-full px-3.5 py-2 font-display font-semibold text-ink/80 hover:bg-surface-tint hover:text-ink">
            {label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <ModeToggle />
        <Link href="/join" className={buttonClass("secondary", "sm", "hidden sm:inline-flex")}>
          Join a game
        </Link>
        <Link href="/host" className={buttonClass("primary", "sm", "whitespace-nowrap")}>
          Host a game
        </Link>
      </div>
    </header>
  );
}
