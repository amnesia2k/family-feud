import Link from "next/link";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

const COPY = {
  signedOut: { icon: "key", title: "Sign in to host", body: "Sign in with the account that created this game to open its controls." },
  notFound: { icon: "alert", title: "Room not found", body: "This game doesn't exist. Check the link, or start a new game." },
  forbidden: { icon: "users", title: "Not your game", body: "This game belongs to another host account. Sign in with that account to run it." },
};

/** Why this console can't open: signed out, a wrong link, or someone else's game. */
export function NoAccess({ status, room }: { status: "signedOut" | "notFound" | "forbidden"; room: string }) {
  const copy = COPY[status];
  return (
    <main className="felt-table grid min-h-dvh place-items-center p-4">
      <ModeToggle className="mode-toggle-floating" />
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-6 text-center sm:p-8">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-tint text-brand">
          <SiteIcon name={copy.icon} className="h-8 w-8" />
        </span>
        <h1 className="font-display text-3xl font-bold">{copy.title}</h1>
        <p className="text-pretty text-muted">{copy.body}</p>
        {status === "signedOut" ? (
          <Link href={`/sign-in?redirect_url=${encodeURIComponent(`/host/${room}`)}`} className={buttonClass("primary", "lg", "w-full")}>
            Sign in
          </Link>
        ) : (
          <Link href="/host" className={buttonClass("primary", "lg", "w-full")}>
            <SiteIcon name="home" className="h-5 w-5" /> Your games
          </Link>
        )}
      </div>
    </main>
  );
}
