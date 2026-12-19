"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { notify } from "@/components/toast.tsx";
import { AvatarPicker } from "@/components/ui/avatar-picker.tsx";
import { Button } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";
import { outcomeFor, ResultScreen } from "@/components/ui/result-screen.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { clearTeamPass, saveTeamPass, useTeamPass } from "@/features/game/team-token.ts";
import { useEventGuestToken } from "@/features/events/guest-token.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import type { PlayerScreenProps } from "@/platform/shells/screens.ts";
import { api } from "../../../../convex/_generated/api";
import type { PlayerView } from "../views.ts";
import { randomFriendlyName } from "@/platform/nicknames.ts";
import { AnswerPad, ResultCard, TeamTag, TwoStepJoin } from "./player-parts.tsx";
import { ordinal, PlayerFace, teamName, teamSlot } from "./quiz-parts.tsx";
import { useQuizPlayer } from "./use-quiz.ts";

/** Matches the server's player-name limit (convex/participants.ts). */
const NAME_MAX = 30;
/** Palette slot for the avatar picker: players have no team colour. */
const PICKER_SLOT = 2;

/** Quiz Race on a phone: join with a name and avatar, then race to the right answer. */
export default function QuizRacePlayer({ code }: PlayerScreenProps) {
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
          <h1 className="font-display text-4xl font-bold">Join the race</h1>
          <p className="mt-1 text-muted">Answer on this phone. Right and fast scores the most.</p>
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
          <p className="text-sm text-muted">Stuck? Roll the dice for a party name.</p>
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
  const { result, serverNow, answer, verify } = useQuizPlayer(roomId, token, presenceId);
  if (!result) return <LoadingScreen label="Connecting" />;
  // The join info flips to "You were removed" a moment later.
  if (result.status !== "ok") return <LoadingScreen label="Checking your place" />;
  const view = result.view;
  // The same full-screen end as every game: confetti for the winners, "So close!" for the rest.
  if (view.stage === "final" && view.you && !view.pending) return <FinalResult view={view} you={view.you} />;

  async function pick(choice: number) {
    const ack = await answer(choice);
    if (!ack.ok) notify.warning(ack.error ?? "Answer not accepted.", { id: "answer" });
  }

  return (
    <PhoneShell eyebrow={<RoomCode code={code} size="sm" />}>
      <div className="flex flex-col gap-5">
        {view.pending ? (
          <TwoStepJoin onVerify={verify} />
        ) : (
          <>
            <YouBar view={view} />
            {view.stage === "lobby" && <Lobby view={view} />}
            {view.stage === "question" && <AnswerPad view={view} serverNow={serverNow} onPick={pick} />}
            {view.stage === "reveal" && <ResultCard view={view} />}
            {view.stage === "standings" && <Standing view={view} />}
          </>
        )}
      </div>
    </PhoneShell>
  );
}

/** Name, score and place, always at the top. */
function YouBar({ view }: { view: PlayerView }) {
  const you = view.you;
  if (!you) return null;
  return (
    <div className="flex items-center gap-3">
      <PlayerFace name={you.name} avatar={you.avatar} seed={you.id} className="h-10 w-10 text-2xl" />
      <span className="min-w-0 flex-1 truncate font-display font-bold">{you.name}</span>
      <span className="shrink-0 font-display font-bold tabular-nums">
        {you.score} pts{view.number > 0 && view.mode === "classic" && <span className="text-muted"> · {ordinal(you.rank)}</span>}
      </span>
    </div>
  );
}

function Lobby({ view }: { view: PlayerView }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <h1 className="font-display text-3xl font-bold">You&apos;re in!</h1>
      {view.you && <p className="text-lg">
        You&apos;re playing as <strong>{view.you.name}</strong>.
      </p>}
      {view.you?.team && <TeamTag team={view.you.team} />}
      <p className="text-muted">Watch the TV. Questions show there; tap the matching colour and shape here.</p>
    </div>
  );
}

/** Podium gold, the same colour the TV gives first place, for a solo player's win. */
const SOLO_SLOT = 3;

type You = NonNullable<PlayerView["you"]>;

/** Your end: your team against the others in team mode, or you against the leader. */
function FinalResult({ view, you }: { view: PlayerView; you: You }) {
  const mine = view.yourTeam;
  if (mine) {
    const playing = view.teams.filter((t) => t.members > 0);
    const others = playing.filter((t) => t.team !== mine.team);
    return (
      <ResultScreen
        outcome={outcomeFor(mine.rank, playing.map((t) => t.rank))}
        slot={teamSlot(mine.team)}
        you={`${you.name} and the ${teamName(mine.team)}`}
        winner={joinNames(others.filter((t) => t.rank === 1).map((t) => `The ${teamName(t.team)}`))}
        scores={[
          { label: "You", name: teamName(mine.team), score: mine.score, slot: teamSlot(mine.team) },
          ...others.map((t) => ({ label: others.length === 1 ? "Them" : ordinal(t.rank), name: teamName(t.team), score: t.score, slot: teamSlot(t.team) })),
        ]}
      />
    );
  }
  const rivals = view.players.filter((p) => p.id !== you.id);
  // Beside your score: the winner if it wasn't you, or whoever came closest if it was.
  const beside = you.rank === 1 ? rivals[0] : rivals.find((p) => p.rank === 1);
  return (
    <ResultScreen
      outcome={outcomeFor(you.rank, view.players.map((p) => p.rank))}
      slot={SOLO_SLOT}
      you={you.name}
      winner={joinNames(rivals.filter((p) => p.rank === 1).map((p) => p.name))}
      scores={[
        { label: `You · ${ordinal(you.rank)}`, name: you.name, score: you.score },
        ...(beside ? [{ label: ordinal(beside.rank), name: beside.name, score: beside.score }] : []),
      ]}
    />
  );
}

/** "Ada", "Ada and Tunde", "Ada, Tunde and 3 others": a short line, however many tie. */
function joinNames(names: string[]): string | undefined {
  if (names.length === 0) return undefined;
  if (names.length <= 2) return names.join(" and ");
  return `${names[0]}, ${names[1]} and ${names.length - 2} other${names.length === 3 ? "" : "s"}`;
}

function Standing({ view }: { view: PlayerView }) {
  const you = view.you;
  if (!you) return null;
  const team = view.yourTeam;
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
      {team ? (
        <>
          <p className="font-display font-bold text-muted">Your team is</p>
          <h1 className="font-display text-6xl font-bold">{ordinal(team.rank)}</h1>
          <TeamTag team={team.team} />
          <p className="font-display text-xl font-bold tabular-nums">Team score {team.score}</p>
          <p className="text-muted">You scored {you.score}.</p>
        </>
      ) : (
        <>
          <p className="font-display font-bold text-muted">You&apos;re in</p>
          <h1 className="font-display text-6xl font-bold">{ordinal(you.rank)}</h1>
          <p className="font-display text-2xl font-bold tabular-nums">{you.score} points</p>
        </>
      )}
      <p className="text-muted">Next question coming up.</p>
    </div>
  );
}
