"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef, useState } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { notify } from "@/components/toast.tsx";
import { AvatarPicker } from "@/components/ui/avatar-picker.tsx";
import { Button } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { clearTeamPass, saveTeamPass, useTeamPass } from "@/features/game/team-token.ts";
import { errorMessage } from "@/features/game/to-ack.ts";
import { useApplyLook } from "@/features/theme/look.ts";
import { screensFor } from "@/games/client-registry.tsx";
import { randomFriendlyName } from "@/platform/nicknames.ts";
import { api } from "../../../convex/_generated/api";
import { EventGuestTokenProvider } from "./guest-token.tsx";
import { GuestStandings } from "./guest-standings.tsx";

/** Matches the server's guest-name limit (convex/events.ts). */
const NAME_MAX = 30;
/** Palette slot for the avatar picker: guests have no team colour. */
const PICKER_SLOT = 2;

type GuestResult = Extract<FunctionReturnType<typeof api.events.guest>, { status: "ok" }>;
type CurrentGame = NonNullable<GuestResult["current"]>;

/**
 * A guest's phone at an Event Mode event: join once with a name and avatar,
 * then follow the night. While a game is on the phone becomes that game's
 * phone (joined with the same token); between games it shows the guest's
 * points and the leaderboard. The event pass is kept under the event code,
 * like a room pass, with the event ID in `roomId`.
 */
export function EventPlayer({ code, eventName, ended, look }: { code: string; eventName: string; ended: boolean; look: GuestResult["look"] }) {
  useApplyLook(look);
  const pass = useTeamPass(code);
  const result = useQuery(api.events.guest, pass ? { code, token: pass.token } : "skip");

  if (pass === undefined) return <LoadingScreen label="Finding the event" />;
  if (!pass && ended) {
    return (
      <PhoneShell eyebrow={<RoomCode code={code} size="sm" />}>
        <div className="flex flex-col items-center gap-3 text-center" role="status">
          <h1 className="font-display text-3xl font-bold text-balance">{eventName} has ended</h1>
          <p className="text-muted">Thanks for coming! The final results are on the TV.</p>
        </div>
      </PhoneShell>
    );
  }
  if (!pass) return <EventJoinForm code={code} eventName={eventName} />;
  if (!result) return <LoadingScreen label={`Joining ${eventName}`} />;
  if (result.status !== "ok") {
    return (
      <PhoneShell eyebrow={<RoomCode code={code} size="sm" />}>
        <div className="flex flex-col items-center gap-4 text-center" role="status">
          <h1 className="font-display text-3xl font-bold">You&apos;re off the guest list</h1>
          <p className="text-muted">The host removed this phone from {eventName}. You can join again with a new name.</p>
          <Button size="lg" className="w-full" onClick={() => clearTeamPass(code)}>
            Join again
          </Button>
        </div>
      </PhoneShell>
    );
  }
  const { current, event } = result;
  if (current && event.screen === "game" && !event.ended) return <InGame key={current.code} current={current} guest={result} token={pass.token} />;
  return <Between guest={result} />;
}

function EventJoinForm({ code, eventName }: { code: string; eventName: string }) {
  const join = useMutation(api.events.join);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    const id = notify.loading("Joining…");
    try {
      const r = await join({ code, name, ...(avatar ? { avatar } : {}) });
      if (!r.ok) notify.error(r.error, { id });
      else {
        saveTeamPass(code, { roomId: r.eventId, token: r.token });
        notify.success("You're in!", { id, description: "Keep this page open. It follows every game tonight." });
      }
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't join. Check the connection and try again."), { id });
    }
    setBusy(false);
  }

  return (
    <PhoneShell eyebrow={<RoomCode code={code} size="sm" />}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) void submit();
        }}
      >
        <div className="text-center">
          <p className="label text-muted">You&apos;re invited to</p>
          <h1 className="font-display text-4xl font-bold text-balance">{eventName}</h1>
          <p className="mt-1 text-muted">Join once and play every game tonight. Your points add up on the leaderboard.</p>
        </div>
        <div className="flex flex-col gap-1">
          <label className="label" htmlFor="guest-name">
            Your name
          </label>
          <div className="flex gap-2">
            <input id="guest-name" className="input min-h-14 min-w-0 flex-1 text-xl" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} autoComplete="off" autoFocus enterKeyHint="go" />
            <button type="button" className="mode-toggle !h-14 !w-14 shrink-0 text-2xl" onClick={() => setName(randomFriendlyName())} aria-label="Pick a random name" title="Random name">
              🎲
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <p className="label">
            Pick your avatar <span className="font-normal text-muted">(optional)</span>
          </p>
          <AvatarPicker value={avatar} onChange={setAvatar} slot={PICKER_SLOT} label="Your avatar" />
        </div>
        <Button type="submit" size="lg" disabled={!name.trim()} loading={busy} loadingLabel="Joining…">
          Join the party
        </Button>
      </form>
    </PhoneShell>
  );
}

/**
 * The game on now. Player games join the guest straight in under their event
 * name; seat games (Survey Says' two buzzers) show the game's own team
 * screen, which joins with the guest's token too.
 */
function InGame({ current, guest, token }: { current: CurrentGame; guest: GuestResult; token: string }) {
  const roomPass = useTeamPass(current.code);
  const join = useMutation(api.participants.join);
  const [joinError, setJoinError] = useState<string | null>(null);
  const tried = useRef(false);
  const autoJoin = roomPass === null && current.mode === "players" && current.open && !joinError;

  useEffect(() => {
    if (!autoJoin || tried.current) return;
    tried.current = true;
    const { name, avatar } = guest.you;
    join({ code: current.code, name, token, ...(avatar ? { avatar } : {}) })
      .then((r) => {
        if (r.ok) saveTeamPass(current.code, { roomId: r.roomId, token: r.token });
        // The game's own join form takes over, so the guest can pick another name.
        else setJoinError(r.error);
      })
      .catch((e) => setJoinError(errorMessage(e, "Couldn't join the game.")));
  }, [autoJoin, current.code, guest.you, join, token]);

  const screens = screensFor(current.gameId);
  if (roomPass === undefined || autoJoin) return <LoadingScreen label={`Joining ${current.gameName}`} />;
  if (!screens) return <Between guest={guest} note="This game needs a newer page. Reload to join in." />;
  if (roomPass === null && current.mode === "players" && !current.open) {
    return <Between guest={guest} note={`${current.gameName} started without you. Watch the TV: you're in the next one.`} />;
  }
  return (
    <EventGuestTokenProvider value={token}>
      <screens.Player code={current.code} />
    </EventGuestTokenProvider>
  );
}

const SCREEN_NOTE: Record<GuestResult["event"]["screen"], string> = {
  welcome: "The games start soon. Keep this page open: it moves to each game by itself.",
  game: "The next game starts soon.",
  break: "Short break. Grab a drink: the next game starts soon.",
  results: "That's the night! Here's how everyone finished.",
};

/** Between games: the guest's points, their place and the board. */
function Between({ guest, note }: { guest: GuestResult; note?: string }) {
  const { event, you, board, guestCount } = guest;
  return (
    <PhoneShell eyebrow={<RoomCode code={event.code} size="sm" />}>
      <div className="flex flex-col gap-5">
        <div className="text-center">
          <p className="label text-muted">{event.name}</p>
          <h1 className="font-display text-3xl font-bold">Hi, {you.name}</h1>
          <p className="mt-1 text-muted" role="status">
            {note ?? SCREEN_NOTE[event.screen]}
          </p>
        </div>
        <GuestStandings rows={board} you={you} guestCount={guestCount} />
      </div>
    </PhoneShell>
  );
}
