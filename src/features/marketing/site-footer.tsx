import Link from "next/link";
import { PartyDeckLogo } from "./partydeck-logo.tsx";

/** Footer of the public pages. */
export function SiteFooter() {
  return (
    <footer className="border-t-2 border-line px-5 py-10 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-6">
        <PartyDeckLogo />
        <nav className="flex flex-wrap gap-5 font-display font-semibold text-muted" aria-label="Footer">
          <Link href="/host" className="hover:text-ink">Host a game</Link>
          <Link href="/join" className="hover:text-ink">Join a game</Link>
          <Link href="/games" className="hover:text-ink">Games</Link>
          <Link href="/how-to-play" className="hover:text-ink">How to play</Link>
        </nav>
        <p className="ml-auto text-sm text-muted">Party games for every room.</p>
      </div>
    </footer>
  );
}
