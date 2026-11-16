import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col">
      <header className="surface-dark bg-royal px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-10 text-white">
        <div className="mx-auto flex max-w-xl flex-col gap-6">
          <h1 className="font-display text-6xl leading-none font-black">Family Feud</h1>
          <p className="text-lg">Guess what 100 people said. Two teams, phone buzzers, and a big board for the room.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/host" className="btn-gold text-lg">
              Host a game
            </Link>
            <Link href="/join" className="btn-secondary text-lg">
              Join with code
            </Link>
          </div>
        </div>
      </header>
      <section className="mx-auto grid w-full max-w-xl gap-3 p-6 text-sm">
        <Device title="Moderator" body="Hosts on a phone: creates the room, reads questions, judges answers." />
        <Device title="Each team" body="One phone per team becomes the buzzer. Scan the QR code on the big screen." />
        <Device title="Laptop + projector" body="Opens the board link the moderator shares. Read-only." />
        <Link href="/how-to-play" className="btn-secondary mt-2">
          How to play
        </Link>
      </section>
    </main>
  );
}

function Device({ title, body }: { title: string; body: string }) {
  return (
    <div className="card flex gap-3 !p-3">
      <span className="font-display font-black whitespace-nowrap">{title}</span>
      <span className="text-muted">{body}</span>
    </div>
  );
}
