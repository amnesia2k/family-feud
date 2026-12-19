"use client";

import { GuestStandings, type StandingRow } from "@/features/events/guest-standings.tsx";
import { EventModeSection } from "@/features/marketing/event-mode.tsx";
import { GallerySection, Specimen } from "./gallery-layout.tsx";

const ROWS: StandingRow[] = [
  { guestId: "g1", name: "Auntie Bisi", avatar: "fox", points: 8, rank: 1 },
  { guestId: "g2", name: "Tunde", avatar: null, points: 7, rank: 2 },
  { guestId: "g3", name: "Zainab", avatar: "panda", points: 7, rank: 2 },
];
const YOU: StandingRow = { guestId: "g9", name: "You", avatar: null, points: 2, rank: 9 };

/** Event Mode: the phone's leaderboard (with and without the guest in the top rows) and the home page section. */
export function EventSection() {
  return (
    <GallerySection id="events" title="Event Mode" intro="The leaderboard a guest's phone shows between games, and the public Event Mode section on the home page.">
      <div className="grid gap-5 md:grid-cols-2">
        <Specimen label="Guest standings: you in the top rows">
          <GuestStandings rows={ROWS} you={ROWS[2]} guestCount={12} />
        </Specimen>
        <Specimen label="Guest standings: you further down">
          <GuestStandings rows={ROWS} you={YOU} guestCount={12} />
        </Specimen>
      </div>
      <EventModeSection />
    </GallerySection>
  );
}
