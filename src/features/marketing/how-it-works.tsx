import { SiteIcon } from "@/components/site-icon";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";

/** Three steps, each with a small picture of what the host actually sees. */
export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-8 bg-paper px-5 py-20 sm:px-8" aria-labelledby="how-title">
      <div className="mx-auto max-w-7xl">
        <p className="font-display font-bold text-brand">How it works</p>
        <h2 id="how-title" className="max-w-3xl font-display text-4xl font-bold text-balance sm:text-5xl">
          From &ldquo;who&apos;s playing?&rdquo; to first buzz in two minutes.
        </h2>
        <ol className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-3">
          <Step number={1} title="Open a room" body="Sign in, pick a game and a pack (or write your own) and open a room. Put the board on the TV or projector.">
            <div className="flex items-center justify-center gap-3 rounded-[var(--radius-panel)] bg-canvas p-5">
              <SiteIcon name="tv" className="h-10 w-10 text-brand" />
              <RoomCode code="K7QPM" size="sm" />
            </div>
          </Step>
          <Step number={2} title="Guests scan the QR" body="Guests scan the code on the TV, type a name and land on a team or play solo, depending on the game. No app, no accounts, any phone with a browser.">
            <div className="flex flex-wrap items-center justify-center gap-3 rounded-[var(--radius-panel)] bg-canvas p-5">
              <span className="grid h-16 w-16 grid-cols-3 gap-1 rounded-lg bg-ink p-2" aria-hidden="true">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className={`rounded-[2px] ${[0, 2, 4, 6, 8, 5].includes(i) ? "bg-paper" : ""}`} />
                ))}
              </span>
              <SiteIcon name="arrow" className="h-6 w-6 text-muted" />
              <span className="flex flex-col gap-1.5">
                <span className="flex items-center gap-1.5 rounded-lg bg-brand px-2.5 py-1 font-display text-sm font-bold text-on-brand">
                  <TeamShape shape="circle" className="h-3 w-3" /> Aunties
                </span>
                <span className="flex items-center gap-1.5 rounded-lg bg-accent px-2.5 py-1 font-display text-sm font-bold text-on-accent">
                  <TeamShape shape="square" className="h-3 w-3" /> Groomsmen
                </span>
              </span>
            </div>
          </Step>
          <Step number={3} title="Run the show" body="You start each round and reveal answers from your phone. The TV plays it big; the phones buzz, answer and give clues.">
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-[var(--radius-panel)] bg-canvas p-5">
              <span className="btn-accent !min-h-11 pointer-events-none">Start</span>
              <span className="btn-secondary !min-h-11 pointer-events-none">Reveal</span>
              <span className="btn-primary !min-h-11 pointer-events-none">Next</span>
            </div>
          </Step>
        </ol>
      </div>
    </section>
  );
}

function Step({ number, title, body, children }: { number: number; title: string; body: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-6" style={{ boxShadow: "0 6px 0 var(--color-line)" }}>
      <span className="grid h-12 w-12 place-items-center rounded-full bg-brand font-display text-2xl font-bold text-on-brand" aria-hidden="true">
        {number}
      </span>
      <h3 className="font-display text-2xl font-bold">{title}</h3>
      <p className="text-pretty text-muted">{body}</p>
      <div className="mt-auto" aria-hidden="true">
        {children}
      </div>
    </li>
  );
}
