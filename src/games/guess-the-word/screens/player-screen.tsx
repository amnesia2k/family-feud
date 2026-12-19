"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { AvatarPicker } from "@/components/ui/avatar-picker.tsx";
import { Button } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";
import { outcomeFor, ResultScreen } from "@/components/ui/result-screen.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { clearTeamPass, saveTeamPass, useTeamPass } from "@/features/game/team-token.ts";
import { useEventGuestToken } from "@/features/events/guest-token.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import type { Ack } from "@/platform/ack.ts";
import { ordinal } from "@/platform/leaderboard.ts";
import { randomFriendlyName } from "@/platform/nicknames.ts";
import type { PlayerScreenProps } from "@/platform/shells/screens.ts";
import { api } from "../../../../convex/_generated/api";
import type { PlayerCommand } from "../types.ts";
import type { PlayerView } from "../views.ts";
import { byRank, MODE_COPY, passesLine, PlayerFace, TeamMark, teamName, teamSlot, TurnClock } from "./word-parts.tsx";
import { useWordsPlayer } from "./use-words.ts";

/** Matches the server's player-name limit (convex/participants.ts). */
const NAME_MAX = 30;
/** Palette slot for the avatar picker: the team is dealt after joining. */
const PICKER_SLOT = 6;
/** A short buzz on tap, so the clue giver feels the word go in without looking down. */
const TAP_VIBRATE_MS = 30;

/** Guess the Word on a phone: join, then give clues when it's your turn or guess with your team. */
export default function GuessTheWordPlayer({ code }: PlayerScreenProps) {
  const pass = useTeamPass(code);
  const info = useQuery(api.participants.joinInfo, pass === undefined ? "skip" : { code, token: pass?.token });
  if (!info) return <LoadingScreen label={`Looking up game ${code}`} />;
  if (pass && info.you) return <Playing code={code} roomId={pass.roomId} token={pass.token} presenceId={info.you.presenceId} />;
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
  // At an Event Mode event the phone keeps the guest's token, so its places count for them.
  const guestToken = useEventGuestToken();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    const id = notify.loading("Joining…");
    try {
      const r = await join({ code, name, ...(avatar ? { avatar } : {}), ...(guestToken ? { token: guestToken } : {}) });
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
          <h1 className="font-display text-4xl font-bold">Join the game</h1>
          <p className="mt-1 text-muted">You&apos;ll be put in a team. When it&apos;s your turn, the word shows on this phone.</p>
        </div>
        <div className="flex flex-col gap-1">
          <label className="label" htmlFor="player-name">
            Your name
          </label>
          <div className="flex gap-2">
            <input id="player-name" className="input min-h-14 min-w-0 flex-1 text-xl" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} autoComplete="off" autoFocus enterKeyHint="go" />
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
          Join
        </Button>
      </form>
    </PhoneShell>
  );
}

function Playing({ code, roomId, token, presenceId }: { code: string; roomId: string; token: string; presenceId: string }) {
  const { result, serverNow, send } = useWordsPlayer(roomId, token, presenceId);
  const [busy, setBusy] = useState(false);
  if (!result) return <LoadingScreen label="Connecting" />;
  // The join info flips to "You were removed" a moment later.
  if (result.status !== "ok") return <LoadingScreen label="Checking your place" />;
  const view = result.view;
  // The same full-screen end as every game: confetti for the winners, "So close!" for the rest.
  if (view.stage === "final" && view.you) return <FinalResult view={view} team={view.you.team} name={view.you.name} />;

  async function act(cmd: PlayerCommand) {
    if (busy) return;
    navigator.vibrate?.(TAP_VIBRATE_MS);
    setBusy(true);
    const ack: Ack = await send(cmd);
    setBusy(false);
    if (!ack.ok && ack.code !== "stale") notify.warning(ack.error ?? "Not accepted.", { id: "words-tap" });
  }

  return (
    <PhoneShell eyebrow={<RoomCode code={code} size="sm" />}>
      <div className="flex flex-col gap-5">
        <YouBar view={view} />
        {view.stage === "lobby" && (
          <div className="flex flex-col items-center gap-3 text-center">
            <h1 className="font-display text-3xl font-bold">You&apos;re in!</h1>
            <p className="text-muted">Watch the TV. When it&apos;s your turn to give clues, the word shows here and nowhere else.</p>
          </div>
        )}
        {view.stage === "ready" && <Ready view={view} busy={busy} onGo={() => act({ type: "go" })} />}
        {view.stage === "turn" && <Turn view={view} busy={busy} serverNow={serverNow} onMark={(type) => act({ type, card: view.card })} />}
        {view.stage === "review" && <Review view={view} />}
      </div>
    </PhoneShell>
  );
}

/** Name, team and team score, always at the top. */
function YouBar({ view }: { view: PlayerView }) {
  const you = view.you;
  if (!you) return null;
  const team = view.teams.find((t) => t.team === you.team);
  return (
    <div className="flex items-center gap-3">
      <PlayerFace name={you.name} avatar={you.avatar} seed={you.id} className="h-10 w-10 text-2xl" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display font-bold">{you.name}</span>
        <span className="flex items-center gap-1.5 text-sm text-muted">
          <TeamMark team={you.team} className="h-4 w-4" /> {teamName(you.team)}
        </span>
      </span>
      {team && <span className="shrink-0 font-display text-xl font-bold tabular-nums">{team.score} pts</span>}
    </div>
  );
}

function Ready({ view, busy, onGo }: { view: PlayerView; busy: boolean; onGo: () => void }) {
  if (view.team === null) return null;
  if (view.role === "giver") {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <TeamMark team={view.team} className="h-16 w-16" />
        <h1 className="font-display text-4xl font-bold">You&apos;re up!</h1>
        <p className="text-lg">
          <strong>{MODE_COPY[view.mode].giver}</strong> to your team. {MODE_COPY[view.mode].rule}
        </p>
        <p className="text-muted">
          Hold your phone so only you can see it. You have {view.seconds} seconds. {passesLine(0, view.passLimit) ?? "Pass as often as you like."}
        </p>
        <Button size="lg" className="w-full" loading={busy} loadingLabel="Starting…" onClick={onGo} icon={<SiteIcon name="play" className="h-5 w-5" />}>
          Start the clock
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <TeamMark team={view.team} className="h-14 w-14" />
      <h1 className="font-display text-3xl font-bold">{view.role === "guesser" ? "Your team is up!" : `${teamName(view.team)} is up`}</h1>
      <p className="text-muted">
        {view.role === "guesser"
          ? `${view.giver?.name ?? "Your clue giver"} ${view.mode === "charades" ? "acts" : "describes"}. Shout your guesses!`
          : "Watch them play. No helping!"}
      </p>
    </div>
  );
}

function Turn({ view, busy, serverNow, onMark }: { view: PlayerView; busy: boolean; serverNow: () => number; onMark: (type: "correct" | "pass") => void }) {
  if (view.team === null) return null;
  const passes = passesLine(view.passes, view.passLimit);
  const canPass = view.passLimit === null || view.passes < view.passLimit;
  if (view.role === "giver") {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-lg font-bold">{MODE_COPY[view.mode].giver}!</p>
          <TurnClock deadline={view.deadline} total={view.seconds} serverNow={serverNow} size="4rem" />
        </div>
        <div className="grid min-h-44 place-items-center rounded-[var(--radius-sheet)] border-2 border-line bg-surface-tint p-6 text-center" aria-live="polite">
          <p className="font-display text-4xl leading-tight font-bold break-words text-balance sm:text-5xl">{view.word ?? "…"}</p>
        </div>
        <p className="text-center text-sm text-muted">
          {view.turnCorrect} so far{passes ? ` · ${passes}` : ""}
        </p>
        <div className="grid grid-cols-[2fr_1fr] gap-3">
          <Button size="lg" className="min-h-20 text-xl" disabled={busy || !view.word} onClick={() => onMark("correct")} icon={<SiteIcon name="check" className="h-6 w-6" />}>
            Got it
          </Button>
          <Button size="lg" variant="secondary" className="min-h-20" disabled={busy || !view.word || !canPass} onClick={() => onMark("pass")}>
            Pass
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <TurnClock deadline={view.deadline} total={view.seconds} serverNow={serverNow} size="6rem" />
      <h1 className="font-display text-3xl font-bold">{view.role === "guesser" ? "Guess! Shout it out" : `${teamName(view.team)} is guessing`}</h1>
      <p className="font-display text-5xl font-bold tabular-nums">{view.turnCorrect}</p>
      <p className="text-muted">{view.role === "guesser" ? `words so far. Watch ${view.giver?.name ?? "your clue giver"}!` : "words so far. Keep quiet!"}</p>
    </div>
  );
}

function Review({ view }: { view: PlayerView }) {
  if (view.team === null) return null;
  const words = view.turnWords ?? [];
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-center font-display text-3xl font-bold">
        {teamName(view.team)} got {view.turnCorrect}
      </h1>
      {words.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-2" aria-label="This turn's words">
          {words.map((w, i) => (
            <li key={i} className={`rounded-full border-2 px-3 py-1 font-semibold ${w.correct ? "border-success bg-success/10" : "border-line text-muted line-through"}`}>
              {w.word}
            </li>
          ))}
        </ul>
      )}
      <p className="text-center text-muted">Next turn coming up.</p>
    </div>
  );
}

/** Your team's end: you first, then the others best first. */
function FinalResult({ view, team, name }: { view: PlayerView; team: number; name: string }) {
  const mine = view.teams.find((t) => t.team === team);
  const others = byRank(view.teams).filter((t) => t.team !== team);
  const winners = view.teams.filter((t) => t.rank === 1 && t.team !== team);
  return (
    <ResultScreen
      outcome={outcomeFor(mine?.rank ?? view.teams.length, view.teams.map((t) => t.rank))}
      slot={teamSlot(team)}
      you={`${name} and the ${teamName(team)}`}
      winner={winners.map((t) => `The ${teamName(t.team)}`).join(" and ") || undefined}
      scores={[
        { label: "You", name: teamName(team), score: mine?.score ?? 0, slot: teamSlot(team) },
        ...others.map((t) => ({ label: others.length === 1 ? "Them" : ordinal(t.rank), name: teamName(t.team), score: t.score, slot: teamSlot(t.team) })),
      ]}
    />
  );
}
