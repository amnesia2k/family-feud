"use client";

import { useState } from "react";
import { AvatarPicker } from "@/components/ui/avatar-picker.tsx";
import { Buzzer, type BuzzerState } from "@/components/ui/buzzer.tsx";
import { CodeTilesInput } from "@/components/ui/code-tiles-input.tsx";
import { TeamBadge } from "@/components/ui/team-badge.tsx";
import { TEAM_SLOT } from "@/components/ui/team-slot.ts";
import { GallerySection, Specimen } from "./gallery-layout.tsx";

const BUZZER_STATES: { state: BuzzerState; label: string; caption: string }[] = [
  { state: "live", label: "BUZZ!", caption: "Live: buzzers open (press it)" },
  { state: "pending", label: "Sent!", caption: "Pending: held down until the server answers" },
  { state: "won", label: "First!", caption: "Won the buzz" },
  { state: "lost", label: "Too late", caption: "The other team was first" },
  { state: "idle", label: "Get ready", caption: "Idle: buzzers not open yet" },
  { state: "offline", label: "Offline", caption: "Offline: reconnecting" },
];

/** The phone controller's pieces: the buzzer in every state, the room-code tiles and the mascot picker. */
export function PhoneSections() {
  const [code, setCode] = useState("K7Q");
  const [presses, setPresses] = useState(0);
  const [avatar, setAvatar] = useState<string | null>("rocket");

  return (
    <GallerySection
      id="phone"
      title="Phone controller"
      intro="What guests hold: the room-code tiles on the join screen and the big buzzer. Team A is slot 1 (coral circle), Team B slot 2 (blue triangle). Only the live buzzer takes a press."
    >
      <Specimen label="Room code tiles (type, paste, or tap to focus)">
        <div className="flex w-full flex-col items-center gap-2">
          <label htmlFor="gallery-room-code" className="sr-only">
            Room code
          </label>
          <CodeTilesInput id="gallery-room-code" value={code} onChange={setCode} />
          <p className="text-sm text-muted">Value: {code || "(empty)"}</p>
        </div>
      </Specimen>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {BUZZER_STATES.map((b) => (
          <Specimen key={b.state} label={b.caption}>
            <div className="w-full max-w-[16rem]">
              <Buzzer slot={TEAM_SLOT.A} state={b.state} label={b.label} onPress={b.state === "live" ? () => setPresses((n) => n + 1) : undefined} />
            </div>
          </Specimen>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Specimen label={`Team B, live (pressed ${presses} times across live buzzers)`}>
          <div className="w-full max-w-[16rem]">
            <Buzzer slot={TEAM_SLOT.B} state="live" label="BUZZ!" onPress={() => setPresses((n) => n + 1)} />
          </div>
        </Specimen>
        <Specimen label="Team B, won the buzz">
          <div className="w-full max-w-[16rem]">
            <Buzzer slot={TEAM_SLOT.B} state="won" label="First!" />
          </div>
        </Specimen>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Specimen label="Mascot picker, Team A (Team B has the lion, so it's crossed out). Arrow keys move.">
          <div className="w-full max-w-[18rem]">
            <AvatarPicker value={avatar} onChange={setAvatar} slot={TEAM_SLOT.A} taken="lion" label="Gallery team mascot" />
          </div>
        </Specimen>
        <Specimen label="The mascot on a team badge">
          <div className="flex flex-col items-start gap-2">
            <TeamBadge slot={TEAM_SLOT.A} name="The Smiths" avatar={avatar} />
            <TeamBadge slot={TEAM_SLOT.B} name="The Joneses" avatar="lion" size="sm" />
          </div>
        </Specimen>
      </div>
    </GallerySection>
  );
}
