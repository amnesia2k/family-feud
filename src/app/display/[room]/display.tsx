"use client";

import { use, useEffect, useRef, useState } from "react";
import { DisplayStage, type JoinInfo } from "@/components/display-stage.tsx";
import { api, useGameSocket, useServerClock } from "@/lib/client.ts";
import { armAudio, audioRunning, playCue, unlockAudio } from "@/lib/sound.ts";
import type { Cue } from "@/shared/types.ts";
import type { PublicView } from "@/shared/views.ts";

export default function Display({ params }: { params: Promise<{ room: string }> }) {
  const { room } = use(params);
  const { view, status, denial, serverNow } = useGameSocket<PublicView>("display", room, (v) => v.revision);
  // Sound is on by default; the Mute button turns it off.
  const [soundOn, setSoundOn] = useState(true);
  const [audioReady, setAudioReady] = useState(false);
  const [join, setJoin] = useState<JoinInfo | null>(null);
  const cue = useCueEffects(view?.cue ?? null, soundOn);
  const now = useServerClock(view?.fastMoney?.status === "running" || view?.clock?.deadline != null, serverNow);

  // Browsers hold audio until the first tap or key press; unlock it then.
  useEffect(() => armAudio(() => setAudioReady(audioRunning())), []);

  useEffect(() => {
    api<JoinInfo>(`/api/display/${room}/join`).then(setJoin, () => setJoin(null));
  }, [room]);

  if (status === "denied") {
    return (
      <Message
        title="Board link not found"
        body={denial === "room-not-found" ? "Copy the board link again from the moderator's phone." : "This link is not valid."}
      />
    );
  }
  if (!view) return <Message title="Connecting…" body="Opening the board." />;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-stage select-none">
      {/* The last confirmed board stays up while reconnecting. */}
      <DisplayStage view={view} now={now} join={join} cue={cue} />
      <Toolbar
        soundOn={soundOn}
        audioReady={audioReady}
        onSound={() => {
          unlockAudio();
          setSoundOn((on) => !on);
        }}
        reconnecting={status !== "online"}
      />
    </main>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <main className="surface-dark flex h-dvh flex-col items-center justify-center gap-3 bg-stage p-6 text-center text-white">
      <h1 className="font-display text-5xl font-black">{title}</h1>
      <p className="text-lg">{body}</p>
    </main>
  );
}

function Toolbar({ soundOn, audioReady, onSound, reconnecting }: { soundOn: boolean; audioReady: boolean; onSound: () => void; reconnecting: boolean }) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const h = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);
  const blocked = soundOn && !audioReady;
  const hideIdle = full && !blocked && !reconnecting;
  return (
    <div className={`surface-dark absolute top-[5dvh] left-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 transition-opacity ${hideIdle ? "opacity-0 focus-within:opacity-100 hover:opacity-100" : ""}`}>
      {reconnecting && <span className="rounded-xl bg-strike px-3 py-2 text-sm font-bold text-white">↻ Reconnecting. Showing the last board</span>}
      {blocked && <span className="rounded-xl bg-gold px-3 py-2 text-sm font-bold text-ink">Tap anywhere to turn sound on</span>}
      <button className="btn-secondary !min-h-10 !py-1.5 text-sm" onClick={onSound} aria-pressed={!soundOn}>
        {soundOn ? "🔊 Mute" : "🔇 Unmute"}
      </button>
      <button
        className="btn-secondary !min-h-10 !py-1.5 text-sm"
        onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
      >
        {full ? "Exit fullscreen" : "⛶ Fullscreen"}
      </button>
    </div>
  );
}

/** Plays a sound and returns the cue to animate whenever the cue id changes. */
function useCueEffects(cue: Cue | null, soundOn: boolean): Cue | null {
  const seen = useRef<number | null>(null);
  const [active, setActive] = useState<Cue | null>(null);
  const latest = useRef({ cue, soundOn });
  useEffect(() => {
    latest.current = { cue, soundOn };
  });
  const cueId = cue?.id ?? null;
  useEffect(() => {
    const current = latest.current.cue;
    if (cueId === null || !current) return;
    if (seen.current === null) {
      seen.current = cueId; // don't replay the cue that was current when the page loaded
      return;
    }
    if (cueId === seen.current) return;
    seen.current = cueId;
    if (latest.current.soundOn) playCue(current.kind);
    const show = setTimeout(() => setActive(current), 0);
    const hide = setTimeout(() => setActive(null), 1400);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [cueId]);
  return active;
}
