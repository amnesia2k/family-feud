"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { notify } from "@/components/toast.tsx";
import { AvatarPicker } from "@/components/ui/avatar-picker.tsx";
import { Button } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { clearTeamPass, saveTeamPass, useTeamPass } from "@/features/game/team-token.ts";
import { errorMessage } from "@/features/game/to-ack.ts";
import type { PlayerScreenProps } from "@/platform/shells/screens.ts";
import { api } from "../../../../convex/_generated/api";
import type { PlayerView } from "../views.ts";
import { ordinal, optionStyle, OptionMark, PlayerFace, QuizClock, useOptionsOpen } from "./quiz-parts.tsx";
import { useQuizPlayer } from "./use-quiz.ts";

/** Matches the server's player-name limit (convex/participants.ts). */
const NAME_MAX = 30;
/** Palette slot for the avatar picker: players have no team colour. */
const PICKER_SLOT = 2;
/** A short buzz on tap, so the phone confirms the answer went in. */
const TAP_VIBRATE_MS = 30;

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
          <h1 className="font-display text-4xl font-bold">Join the race</h1>
          <p className="mt-1 text-muted">Answer on this phone. Right and fast scores the most.</p>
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

function Playing({ code, roomId, token, presenceId }: { code: string; roomId: string; token: string; presenceId: string }) {
  const { result, serverNow, answer } = useQuizPlayer(roomId, token, presenceId);
  if (!result) return <LoadingScreen label="Connecting" />;
  // The join info flips to "You were removed" a moment later.
  if (result.status !== "ok") return <LoadingScreen label="Checking your place" />;
  const view = result.view;

  async function pick(choice: number) {
    navigator.vibrate?.(TAP_VIBRATE_MS);
    const ack = await answer(choice);
    if (!ack.ok) notify.warning(ack.error ?? "Answer not accepted.", { id: "answer" });
  }

  return (
    <PhoneShell eyebrow={<RoomCode code={code} size="sm" />}>
      <div className="flex flex-col gap-5">
        <YouBar view={view} />
        {view.stage === "lobby" && (
          <div className="text-center">
            <h1 className="font-display text-3xl font-bold">You&apos;re in!</h1>
            <p className="mt-1 text-muted">Watch the TV. The first question is coming.</p>
          </div>
        )}
        {view.stage === "question" && <Question view={view} serverNow={serverNow} onPick={pick} />}
        {view.stage === "reveal" && <Result view={view} />}
        {view.stage === "standings" && <Standing view={view} />}
        {view.stage === "final" && <Standing view={view} final />}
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
        {you.score} pts{view.number > 0 && <span className="text-muted"> · {ordinal(you.rank)}</span>}
      </span>
    </div>
  );
}

function Question({ view, serverNow, onPick }: { view: PlayerView; serverNow: () => number; onPick: (choice: number) => void }) {
  const { open } = useOptionsOpen(view.opensAt, view.deadline, serverNow);
  if (!view.question) return null;
  if (view.yourAnswer !== null) {
    const style = optionStyle(view.yourAnswer);
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center" role="status">
        <span className={`grid h-24 w-24 place-items-center rounded-[var(--radius-sheet)] ${style.fill}`} style={{ boxShadow: `0 6px 0 ${style.edge}` }}>
          <TeamShape shape={style.shape} className="h-12 w-12" />
        </span>
        <h1 className="font-display text-3xl font-bold">Answer in!</h1>
        <p className="text-muted">
          You picked {view.question.options[view.yourAnswer]}. {view.answeredCount} of {view.players.length} have answered.
        </p>
      </div>
    );
  }
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-display text-xl leading-tight font-bold text-balance">{view.question.prompt}</h1>
        <QuizClock opensAt={view.opensAt} deadline={view.deadline} total={view.question.seconds} serverNow={serverNow} size="3.5rem" />
      </div>
      {!open && <p className="text-center font-display font-bold text-muted">Get ready…</p>}
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Answers">
        {view.question.options.map((option, i) => {
          const style = optionStyle(i);
          return (
            <button
              key={i}
              type="button"
              disabled={!open}
              onClick={() => onPick(i)}
              className={`flex min-h-32 flex-col items-center justify-center gap-2 rounded-[var(--radius-sheet)] p-3 text-center transition-transform active:translate-y-1 disabled:opacity-50 ${style.fill}`}
              style={{ boxShadow: `0 6px 0 ${style.edge}` }}
            >
              <TeamShape shape={style.shape} className="h-10 w-10" label={`${style.colour} ${style.shape}`} />
              <span className="font-display text-base leading-tight font-bold break-words">{option}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Result({ view }: { view: PlayerView }) {
  const result = view.yourResult;
  const right = view.correct;
  return (
    <div className="flex flex-col items-center gap-4 py-4 text-center" role="status">
      {result?.correct ? (
        <>
          <h1 className="font-display text-4xl font-bold text-success">Correct!</h1>
          <p className="font-display text-5xl font-bold tabular-nums">+{result.points}</p>
          {view.you && view.you.streak >= 2 && <p className="rounded-full bg-accent px-4 py-1 font-display font-bold text-on-accent">{view.you.streak} in a row</p>}
        </>
      ) : (
        <>
          <h1 className="font-display text-4xl font-bold text-strike">{view.yourAnswer === null ? "Too slow!" : "Not this time"}</h1>
          {right !== null && view.question && (
            <p className="flex items-center gap-2 text-lg">
              The answer was <OptionMark index={right} className="h-8 w-8" iconClassName="h-5 w-5" /> <strong>{view.question.options[right]}</strong>
            </p>
          )}
        </>
      )}
      <p className="text-muted">Watch the TV for the standings.</p>
    </div>
  );
}

function Standing({ view, final = false }: { view: PlayerView; final?: boolean }) {
  const you = view.you;
  if (!you) return null;
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
      <p className="font-display font-bold text-muted">{final ? "Game over. You finished" : "You're in"}</p>
      <h1 className="font-display text-6xl font-bold">{ordinal(you.rank)}</h1>
      <p className="font-display text-2xl font-bold tabular-nums">{you.score} points</p>
      <p className="text-muted">{final ? "Thanks for playing!" : "Next question coming up."}</p>
    </div>
  );
}
