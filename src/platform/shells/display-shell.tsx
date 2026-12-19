"use client";

import { useQuery } from "convex/react";
import { use, useEffect, useState, type ReactNode } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useOnline } from "@/features/game/use-online.ts";
import { useApplyLook } from "@/features/theme/look.ts";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import { screensFor } from "@/games/client-registry.tsx";
import { armAudio, audioRunning, unlockAudio } from "@/lib/sound.ts";
import { api } from "../../../convex/_generated/api";

/**
 * The TV board's frame for any game: the full-screen stage, the floating
 * toolbar (sound, fullscreen, light/dark, reconnecting) and the not-found
 * message. The room's game draws the stage; the game's own hook shares this
 * shell's subscription (same query, same args).
 */
export function DisplayShell({ params }: { params: Promise<{ room: string }> }) {
  const { room } = use(params);
  return <RoomBoard room={room} />;
}

/** One room's board in the TV frame. Event Mode's TV shows it while a game is on. */
export function RoomBoard({ room }: { room: string }) {
  const result = useQuery(api.rooms.displayRoom, { roomId: room });
  useApplyLook(result?.status === "ok" ? result.look : undefined);

  if (result?.status === "notFound") {
    return <DisplayMessage title="Board link not found" body="Copy the board link again from the moderator's phone." />;
  }
  if (!result) return <LoadingScreen label="Setting up the board" tone="dark" />;
  const screens = screensFor(result.gameId);
  if (!screens) return <DisplayMessage title="Update needed" body="This room runs a game this page doesn't know yet. Reload the page." />;
  // The last confirmed board stays up while reconnecting.
  return <DisplayFrame>{(soundOn) => <screens.Display room={room} soundOn={soundOn} />}</DisplayFrame>;
}

/** The full-screen TV stage with the floating toolbar. `children` draws the stage and gets the sound setting. */
export function DisplayFrame({ children }: { children: (soundOn: boolean) => ReactNode }) {
  const online = useOnline();
  // Sound is on by default; the Mute button turns it off.
  const [soundOn, setSoundOn] = useState(true);
  const [audioReady, setAudioReady] = useState(false);
  // Browsers hold audio until the first tap or key press; unlock it then.
  useEffect(() => armAudio(() => setAudioReady(audioRunning())), []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-scene-screen select-none">
      {children(soundOn)}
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

/** A full-screen TV message (wrong link, update needed). */
export function DisplayMessage({ title, body }: { title: string; body: string }) {
  return (
    <main className="surface-dark flex h-dvh flex-col items-center justify-center gap-4 bg-scene-screen p-6 text-center text-on-scene">
      <span className="rounded-[var(--radius-control)] bg-accent px-4 py-1.5 font-display text-xl font-bold text-on-accent" style={{ boxShadow: "0 var(--piece-edge) 0 var(--color-accent-edge)" }}>
        PartyDeck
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

