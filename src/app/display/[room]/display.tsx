"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import { use, useEffect, useRef, useState } from "react";
import { DisplayStage } from "@/components/display-stage.tsx";
import { useDisplayRoom } from "@/features/game/use-display-room.ts";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import { useServerClock } from "@/features/game/clock.ts";
import { armAudio, audioRunning, playCue, unlockAudio } from "@/lib/sound.ts";
import type { Cue } from "@/shared/types.ts";
import type { PublicView } from "@/shared/views.ts";

export default function Display({ params }: { params: Promise<{ room: string }> }) {
  const { room } = use(params);
  const { result, online, serverNow } = useDisplayRoom(room);
  const view: PublicView | null = result?.status === "ok" ? result.view : null;
  // Sound is on by default; the Mute button turns it off.
  const [soundOn, setSoundOn] = useState(true);
  const [audioReady, setAudioReady] = useState(false);
  const cue = useCueEffects(view?.cue ?? null, soundOn);
  const now = useServerClock(view?.fastMoney?.status === "running" || view?.clock?.deadline != null, serverNow);

  // Browsers hold audio until the first tap or key press; unlock it then.
  useEffect(() => armAudio(() => setAudioReady(audioRunning())), []);

  const join = useJoinLink(view?.code);

  if (result?.status === "notFound") {
    return <Message title="Board link not found" body="Copy the board link again from the moderator's phone." />;
  }
  if (!view) return <LoadingScreen label="Setting up the board" tone="dark" />;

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
        reconnecting={!online}
      />
    </main>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <main className="surface-dark flex h-dvh flex-col items-center justify-center gap-3 bg-stage p-6 text-center text-on-stage">
      <h1 className="font-display text-5xl font-black">{title}</h1>
      <p className="text-lg">{body}</p>
      <ModeToggle className="mode-toggle-stage mode-toggle-floating" />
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
      {blocked && <span className="rounded-xl bg-accent px-3 py-2 text-sm font-bold text-on-accent">Tap anywhere to turn sound on</span>}
      <button className="btn-secondary !min-h-10 !py-1.5 text-sm" onClick={onSound} aria-pressed={!soundOn}>
        {soundOn ? "🔊 Mute" : "🔇 Unmute"}
      </button>
      <button
        className="btn-secondary !min-h-10 !py-1.5 text-sm"
        onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
      >
        {full ? "Exit fullscreen" : "⛶ Fullscreen"}
      </button>
      <ModeToggle className="mode-toggle-stage" />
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
