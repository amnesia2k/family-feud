import { SiteIcon } from "@/components/site-icon";

const FEATURES: [icon: string, title: string, body: string][] = [
  ["phone", "One job per phone screen", "Guests see one big button at a time, so even the aunty who never plays games is in on it."],
  ["tv", "Readable from the back row", "Huge type, a QR code that stays up while people arrive, and reveals the whole room can feel."],
  ["game", "You run it from your phone", "Start rounds, reveal answers, skip the clock: the host console fits in one hand while the TV does the show."],
  ["users", "No app. No sign-ups.", "Guests join from the browser with a code. Only the host has an account."],
  ["bolt", "Holds up on party Wi-Fi", "Phones reconnect on their own and the board keeps showing the last state while they do."],
  ["palette", "Your party, your look", "Pick the fonts and colours. The TV and every phone follow, in light or dark."],
];

/** Why it works in a real room: the design rules, said as benefits. */
export function FeatureGrid() {
  return (
    <section className="px-5 py-20 sm:px-8" aria-labelledby="features-title">
      <div className="mx-auto max-w-7xl">
        <p className="font-display font-bold text-brand">Built for the room</p>
        <h2 id="features-title" className="max-w-3xl font-display text-4xl font-bold text-balance sm:text-5xl">
          Made for loud rooms, not quiet offices.
        </h2>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([icon, title, body], i) => (
            <li key={title} className="flex gap-4 rounded-[var(--radius-sheet)] bg-paper p-6">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${i % 3 === 0 ? "bg-brand-tint text-brand" : i % 3 === 1 ? "bg-accent-tint text-accent-ink" : "bg-team-2/15 text-team-2"}`}>
                <SiteIcon name={icon} className="h-6 w-6" />
              </span>
              <div>
                <h3 className="font-display text-xl font-bold">{title}</h3>
                <p className="mt-1 text-pretty text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
