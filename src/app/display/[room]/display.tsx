"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import { use, useEffect, useRef, useState } from "react";
import { DisplayStage } from "@/components/display-stage.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useDisplayRoom } from "@/features/game/use-display-room.ts";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import { useServerClock } from "@/features/game/clock.ts";
import { armAudio, audioRunning, playCue, unlockAudio } from "@/lib/sound.ts";
import type { Cue } from "@/games/survey-says/types.ts";
import type { PublicView } from "@/games/survey-says/views.ts";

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
    <main className="relative h-dvh w-full overflow-hidden bg-scene-screen select-none">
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
    <main className="surface-dark flex h-dvh flex-col items-center justify-center gap-4 bg-scene-screen p-6 text-center text-on-scene">
      <span className="rounded-[var(--radius-control)] bg-accent px-4 py-1.5 font-display text-xl font-bold text-on-accent" style={{ boxShadow: "0 var(--piece-edge) 0 var(--color-accent-edge)" }}>
        Survey Says
      </span>
      <h1 className="font-display text-[7vh] leading-tight font-bold text-balance">{title}</h1>
      <p className="max-w-[60ch] text-[3.5vh] text-on-scene/80">{body}</p>
      <ModeToggle className="mode-toggle-floating" />
    </main>
  );
}

/** Stroke icons for the toolbar, drawn on the same 24px grid as SiteIcon. */
const TOOL_ICON = {
  soundOn: "M4 9v6h4l5 4V5L8 9H4Zm12.5-.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12",
  soundOff: "M4 9v6h4l5 4V5L8 9H4Zm12 0 5 6m0-6-5 6",
  enterFull: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  exitFull: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
  reconnect: "M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4",
} as const;

function ToolIcon({ name }: { name: keyof typeof TOOL_ICON }) {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TOOL_ICON[name]} />
    </svg>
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
    <div
      className={`surface-dark absolute top-[5dvh] left-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-scene/85 p-1.5 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.6)] transition-opacity duration-[var(--duration-slide)] ${hideIdle ? "opacity-0 focus-within:opacity-100 hover:opacity-100" : ""}`}
    >
      {reconnecting && (
        <span className="flex items-center gap-1.5 rounded-full bg-strike-solid px-3 py-2 font-display text-sm font-bold text-on-scene" role="status">
          <ToolIcon name="reconnect" /> Reconnecting. Showing the last board
        </span>
      )}
      {blocked && <span className="rounded-full bg-accent px-3 py-2 font-display text-sm font-bold text-on-accent">Tap anywhere to turn sound on</span>}
      <Button variant="secondary" size="sm" className="!rounded-full" onClick={onSound} aria-pressed={!soundOn} icon={<ToolIcon name={soundOn ? "soundOn" : "soundOff"} />}>
        {soundOn ? "Mute" : "Unmute"}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        className="!rounded-full"
        onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
        icon={<ToolIcon name={full ? "exitFull" : "enterFull"} />}
      >
        {full ? "Exit fullscreen" : "Fullscreen"}
      </Button>
      <ModeToggle />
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
