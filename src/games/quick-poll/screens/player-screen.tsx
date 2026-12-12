"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { notify } from "@/components/toast.tsx";
import { AvatarPicker } from "@/components/ui/avatar-picker.tsx";
import { Button } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { clearTeamPass, saveTeamPass, useTeamPass } from "@/features/game/team-token.ts";
import { errorMessage } from "@/features/game/to-ack.ts";
import type { PlayerScreenProps } from "@/platform/shells/screens.ts";
import { api } from "../../../../convex/_generated/api";
import { Countdown, LETTERS, TallyBars } from "./poll-parts.tsx";
import { usePollPlayer } from "./use-poll.ts";

/** Matches the server's player-name limit (convex/participants.ts). */
const NAME_MAX = 30;
/** Palette slot for the avatar picker: players have no team colour. */
const PICKER_SLOT = 1;

/** Quick Poll on a phone: join with a name and avatar, then vote. */
export default function QuickPollPlayer({ code }: PlayerScreenProps) {
  const pass = useTeamPass(code);
  const info = useQuery(api.participants.joinInfo, pass === undefined ? "skip" : { code, token: pass?.token });
  if (!info) return <LoadingScreen label={`Looking up game ${code}`} />;
  if (pass && info.you) return <Voting code={code} roomId={pass.roomId} token={pass.token} presenceId={info.you.presenceId} />;
  if (pass && !info.you) {
    return (
      <PhoneShell eyebrow={<RoomCode code={info.code} size="sm" />}>
        <div className="flex flex-col items-center gap-4 text-center" role="status">
          <h1 className="font-display text-3xl font-bold">You were removed</h1>
          <p className="text-muted">The host took this phone out of the game.</p>
          <Button size="lg" className="w-full" onClick={() => clearTeamPass(code)}>
            Join again
          </Button>
        </div>
      </PhoneShell>
    );
  }
  if (!info.open) {
    return (
      <PhoneShell eyebrow={<RoomCode code={info.code} size="sm" />}>
        <h1 className="text-center font-display text-3xl font-bold">This game has ended</h1>
      </PhoneShell>
    );
  }
  return <JoinForm code={code} roomCode={info.code} />;
}

function JoinForm({ code, roomCode }: { code: string; roomCode: string }) {
  const join = useMutation(api.participants.join);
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
        saveTeamPass(code, { roomId: r.roomId, token: r.token });
        notify.success("You're in!", { id });
      }
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't join. Check the connection and try again."), { id });
    }
    setBusy(false);
  }

  return (
    <PhoneShell eyebrow={<RoomCode code={roomCode} size="sm" />}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) void submit();
        }}
      >
        <div className="text-center">
          <h1 className="font-display text-4xl font-bold">Join the poll</h1>
          <p className="mt-1 text-muted">Vote from this phone. Pick the crowd&apos;s favourite to score.</p>
        </div>
        <div className="flex flex-col gap-1">
          <label className="label" htmlFor="player-name">
            Your name
          </label>
          <input id="player-name" className="input min-h-14 text-xl" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} autoComplete="off" autoFocus enterKeyHint="go" />
        </div>
        <div className="flex flex-col gap-2">
          <p className="label">
            Pick your avatar <span className="font-normal text-muted">(optional)</span>
          </p>
          <AvatarPicker value={avatar} onChange={setAvatar} slot={PICKER_SLOT} label="Your avatar" />
        </div>
        <Button type="submit" size="lg" disabled={!name.trim()} loading={busy} loadingLabel="Joining…">
          Join
        </Button>
      </form>
    </PhoneShell>
  );
}

function Voting({ code, roomId, token, presenceId }: { code: string; roomId: string; token: string; presenceId: string }) {
  const { result, serverNow, vote } = usePollPlayer(roomId, token, presenceId);
  if (!result) return <LoadingScreen label="Connecting" />;
  // The join info flips to "You were removed" a moment later.
  if (result.status !== "ok") return <LoadingScreen label="Checking your place" />;
  const view = result.view;
  const you = view.you;

  async function pick(option: number) {
    navigator.vibrate?.(30);
    const ack = await vote(option);
    if (!ack.ok) notify.warning(ack.error ?? "Vote not accepted.", { id: "vote" });
  }

  return (
    <PhoneShell eyebrow={<RoomCode code={code} size="sm" />}>
      <div className="flex flex-col gap-5">
        {you && (
          <p className="text-center text-sm font-semibold text-muted">
            {you.name} · {you.score} pt{you.score === 1 ? "" : "s"}
            {view.round > 0 && ` · #${you.rank}`}
          </p>
        )}
        {view.stage === "lobby" && (
          <div className="text-center">
            <h1 className="font-display text-3xl font-bold">You&apos;re in!</h1>
            <p className="mt-1 text-muted">Watch the TV. The first question is coming.</p>
          </div>
        )}
        {view.stage === "voting" && view.poll && (
          <>
            <div className="flex items-start justify-between gap-3">
              <h1 className="font-display text-2xl leading-tight font-bold text-balance">{view.poll.question}</h1>
              <Countdown deadline={view.deadline} total={view.poll.seconds} serverNow={serverNow} size="3.5rem" />
            </div>
            <div className="flex flex-col gap-3" role="radiogroup" aria-label="Your vote">
              {view.poll.options.map((o, i) => (
                <Button key={i} size="lg" variant={view.yourVote === i ? "accent" : "secondary"} role="radio" aria-checked={view.yourVote === i} onClick={() => pick(i)} className="!justify-start text-left">
                  {LETTERS[i]}. {o}
                </Button>
              ))}
            </div>
            <p className="text-center text-sm text-muted">{view.yourVote === null ? "Tap an option. You can change it until time runs out." : "Vote in. You can still change it."}</p>
          </>
        )}
        {(view.stage === "revealed" || view.stage === "finished") && view.poll && view.tally && (
          <>
            <h1 className="font-display text-2xl font-bold">{view.stage === "finished" ? "Game over" : "Results"}</h1>
            <TallyBars options={view.poll.options} tally={view.tally} favourites={view.favourites} yourVote={view.yourVote} />
            <p className="text-center font-semibold">
              {view.yourVote === null ? "You didn't vote this time." : view.favourites?.includes(view.yourVote) ? "You picked the favourite: +1!" : "Not the favourite this time."}
            </p>
          </>
        )}
      </div>
    </PhoneShell>
  );
}
