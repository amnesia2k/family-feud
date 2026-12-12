"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { use, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BuzzerScreen } from "@/components/buzzer-screen.tsx";
import { notify } from "@/components/toast.tsx";
import { buttonClass } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { TeamBadge } from "@/components/ui/team-badge.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_SLOT, otherTeam, teamStyle } from "@/components/ui/team-slot.ts";
import { AvatarPicker } from "@/components/ui/avatar-picker.tsx";
import { clearTeamPass, saveTeamPass, useTeamPass } from "@/features/game/team-token.ts";
import { errorMessage } from "@/features/game/to-ack.ts";
import { teamJoinInfo } from "@/features/game/team-join-info.ts";
import { useTeamRoom } from "@/features/game/use-team-room.ts";
import type { TeamId } from "@/games/survey-says/types.ts";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useApplyLook } from "@/features/theme/look.ts";

type ClaimBody = { name: string; avatar?: string } | { team: TeamId };

/** Matches the claim mutation's name limit. */
const TEAM_NAME_MAX = 30;

export default function TeamPhone({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const pass = useTeamPass(code);
  // Live: the slot list updates the moment the other team joins or leaves.
  const raw = useQuery(api.participants.joinInfo, pass === undefined ? "skip" : { code, token: pass?.token });
  const info = raw ? teamJoinInfo(raw) : raw;
  useApplyLook(info?.look);
  const joinRoom = useMutation(api.participants.join);
  const [claiming, setClaiming] = useState<TeamId | "new" | null>(null);
  // A team name typed on /join arrives as ?team=…; join with it straight away.
  const preset = (useSearchParams().get("team") ?? "").trim().slice(0, TEAM_NAME_MAX);
  const [teamName, setTeamName] = useState(preset);
  const [avatar, setAvatar] = useState<string | null>(null);
  const autoJoined = useRef(false);

  /**
   * Ask for a team slot, with a toast from "Joining…" to the result. Touches
   * no React state, so the auto-join effect below can call it too.
   */
  async function requestJoin(body: ClaimBody) {
    const name = "name" in body ? body.name : info?.teams[body.team].name;
    const id = notify.loading("Joining the game…");
    try {
      const r = await joinRoom({ code, ...("team" in body ? { seat: body.team } : body) });
      if (!r.ok) {
        notify.error(r.error, { id });
        return;
      }
      saveTeamPass(code, { roomId: r.roomId, token: r.token });
      notify.success("You're in!", { id, description: name ? `This phone is ${name}'s buzzer.` : "This phone is your team's buzzer." });
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't join. Check the connection and try again."), { id });
    }
  }

  /** Join as a new team (with a name) or rejoin an existing named team. */
  async function claim(body: ClaimBody) {
    setClaiming("team" in body ? body.team : "new");
    await requestJoin(body);
    setClaiming(null);
  }

  // A name typed on /join: join with it once, if a new-team slot is open.
  // Checked after every render (the slot list is live); the ref makes it fire
  // once. It sets no React state, only a toast and the saved pass.
  useEffect(() => {
    if (!info || info.yourTeam || pass || !preset || autoJoined.current) return;
    const free = (["A", "B"] as const).filter((t) => !info.teams[t].claimed);
    if (!free.some((t) => !info.teams[t].named) && !(info.lobby && free.length > 0)) return;
    autoJoined.current = true;
    void requestJoin({ name: preset });
  });

  if (info === null) {
    return (
      <PhoneShell>
        <div className="flex flex-col items-center gap-4 text-center">
          <RoomCode code={code.slice(0, 8)} size="sm" />
          <h1 className="font-display text-3xl leading-tight font-bold">Can&apos;t find that game</h1>
          <p className="text-muted">No game uses the code {code.toUpperCase()}. Check the letters on the TV and try again.</p>
          <Link href="/join" className={buttonClass("primary", "lg", "w-full")}>
            Try another code
          </Link>
        </div>
      </PhoneShell>
    );
  }
  if (!info) {
    return <LoadingScreen label={`Looking up game ${code}`} />;
  }

  if (pass && info.yourTeam) return <TeamBuzzer roomId={pass.roomId} token={pass.token} team={info.yourTeam} />;

  const roomEyebrow = <RoomCode code={info.code} size="sm" />;

  // This phone had a slot, but the host released it.
  if (pass && !info.yourTeam) {
    return (
      <PhoneShell eyebrow={roomEyebrow}>
        <ReleasedNotice>
          <button type="button" className={buttonClass("primary", "lg", "w-full")} onClick={() => clearTeamPass(code)}>
            Rejoin
          </button>
        </ReleasedNotice>
      </PhoneShell>
    );
  }

  const free = (["A", "B"] as const).filter((t) => !info.teams[t].claimed);
  const rejoin = free.filter((t) => info.teams[t].named);
  const lobby = info.lobby;
  const canCreate = free.some((t) => !info.teams[t].named) || (lobby && free.length > 0);
  const joined = (["A", "B"] as const).filter((t) => info.teams[t].claimed && info.teams[t].named);
  // The slot a new team lands in (claim's order), so the picker wears its
  // colour and crosses out the other team's avatar.
  const target = lobby ? free[0] : free.find((t) => !info.teams[t].named);
  const takenAvatar = target ? info.teams[otherTeam(target)].avatar : null;

  if (free.length === 0) {
    return (
      <PhoneShell eyebrow={roomEyebrow}>
        <div className="flex flex-col items-center gap-4 text-center">
          <h1 className="font-display text-3xl leading-tight font-bold">This game is full</h1>
          <div className="flex flex-wrap justify-center gap-2">
            {(["A", "B"] as const).map((t) => (
              <TeamBadge key={t} slot={TEAM_SLOT[t]} name={info.teams[t].name} avatar={info.teams[t].avatar} size="sm" />
            ))}
          </div>
          <p className="text-muted">
            Both teams have a buzzer. If your team&apos;s phone stopped working, ask the host to release it. This page updates by itself.
          </p>
        </div>
      </PhoneShell>
    );
  }

  return (
    <PhoneShell eyebrow={roomEyebrow}>
      <div className="flex flex-col gap-6">
        {canCreate && (
          <form
            className="flex w-full flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (teamName.trim()) void claim({ name: teamName, ...(avatar && avatar !== takenAvatar ? { avatar } : {}) });
            }}
          >
            <div className="text-center">
              <h1 className="font-display text-4xl leading-tight font-bold text-balance">Name your team</h1>
              <p className="mt-1 text-muted">This phone becomes your team&apos;s buzzer. One phone per team.</p>
            </div>
            <div className="flex flex-col gap-1">
              <label className="label" htmlFor="team-name">
                Team name
              </label>
              <input
                id="team-name"
                className="input min-h-14 border-2 text-xl font-semibold"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                maxLength={TEAM_NAME_MAX}
                placeholder="The Smiths"
                autoComplete="off"
                autoFocus
                enterKeyHint="go"
              />
            </div>
            {target && (
              <div className="flex flex-col gap-2">
                <p className="label">
                  Pick your avatar <span className="font-normal text-muted">(optional)</span>
                </p>
                <AvatarPicker value={avatar} onChange={setAvatar} slot={TEAM_SLOT[target]} taken={takenAvatar} label="Team avatar" />
              </div>
            )}
            {joined.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
                <span>Already playing:</span>
                {joined.map((t) => (
                  <TeamBadge key={t} slot={TEAM_SLOT[t]} name={info.teams[t].name} avatar={info.teams[t].avatar} size="sm" />
                ))}
              </div>
            )}
            <button type="submit" className={buttonClass("primary", "lg", "w-full")} disabled={!teamName.trim() || claiming !== null} aria-busy={claiming === "new" || undefined}>
              {claiming === "new" ? "Joining…" : "Join game"}
            </button>
          </form>
        )}
        {rejoin.length > 0 && (
          <div className={`flex w-full flex-col gap-3 ${canCreate ? "border-t-2 border-dashed border-line pt-5" : ""}`}>
            {canCreate ? (
              <p className="text-center text-sm font-semibold text-muted">Lost your phone? Rejoin your team:</p>
            ) : (
              <div className="text-center">
                <h1 className="font-display text-4xl leading-tight font-bold text-balance">Rejoin your team</h1>
                <p className="mt-1 text-muted">The host released this team&apos;s buzzer. Tap your team to take it over.</p>
              </div>
            )}
            {rejoin.map((t) => (
              <RejoinButton key={t} team={t} name={info.teams[t].name} busy={claiming === t} disabled={claiming !== null} onClick={() => claim({ team: t })} />
            ))}
          </div>
        )}
      </div>
    </PhoneShell>
  );
}

/** A named team's slot as a big piece in its own colour and shape. */
function RejoinButton({ team, name, busy, disabled, onClick }: { team: TeamId; name: string; busy: boolean; disabled: boolean; onClick: () => void }) {
  const style = teamStyle(team);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-busy={busy || undefined}
      className={`btn raised w-full !min-h-16 !justify-start gap-3 !px-4 text-left ${style.fill}`}
      style={{ "--edge": style.edge } as CSSProperties}
    >
      <TeamShape shape={style.shape} className="h-7 w-7 shrink-0" label={`${style.colour} ${style.shape}`} />
      <span className="flex min-w-0 flex-col">
        <span className="line-clamp-2 font-display text-xl leading-tight font-bold break-words">{name}</span>
        <span className="font-sans text-sm font-semibold opacity-90">{busy ? "Joining…" : "Rejoin as this team"}</span>
      </span>
    </button>
  );
}

/** The host freed this phone's team slot. `children` is the way back in, when there is one. */
function ReleasedNotice({ team, children }: { team?: TeamId; children?: ReactNode }) {
  const style = team ? teamStyle(team) : null;
  return (
    <div className="flex flex-col items-center gap-4 text-center" role="status">
      <span className={`grid h-16 w-16 place-items-center rounded-full ${style ? style.fill : "bg-surface-tint text-muted"}`} style={style ? { boxShadow: `0 var(--piece-edge) 0 ${style.edge}` } : undefined}>
        {style ? <TeamShape shape={style.shape} className="h-8 w-8" /> : <span className="font-display text-3xl font-bold">?</span>}
      </span>
      <h1 className="font-display text-3xl leading-tight font-bold">This phone was released</h1>
      <p className="text-muted">The host freed this team&apos;s buzzer. Rejoin to keep playing.</p>
      {children}
    </div>
  );
}

function TeamBuzzer({ roomId, token, team }: { roomId: string; token: string; team: TeamId }) {
  const { result, online, buzz: sendBuzz } = useTeamRoom(roomId, token, team);
  const [pending, setPending] = useState(false);
  const saveAvatar = useMutation(api.participants.setAvatar);

  if (result?.status === "revoked" || result?.status === "notFound") {
    // The join info query flips to the Rejoin screen a moment later.
    return (
      <PhoneShell>
        <ReleasedNotice team={team} />
      </PhoneShell>
    );
  }
  if (!result) {
    return <LoadingScreen label="Connecting your buzzer" />;
  }

  const view = result.view;
  const buzzer = view.stage === "faceoff" ? view.round?.buzzer : view.stage === "suddenDeath" ? view.suddenDeath?.buzzer : null;

  async function buzz() {
    if (!buzzer || !view.canBuzz || pending) return;
    setPending(true);
    navigator.vibrate?.(60);
    const ack = await sendBuzz(buzzer.windowId);
    setPending(false);
    // "locked" just means another team got there first; the buzzer shows that.
    if (!ack.ok && ack.code !== "locked") notify.warning(ack.error ?? "Buzz not accepted.", { id: "buzz" });
  }

  async function setAvatar(avatar: string) {
    try {
      const ack = await saveAvatar({ roomId: roomId as Id<"rooms">, token, avatar });
      if (!ack.ok) notify.warning(ack.error ?? "Couldn't change the avatar.", { id: "avatar" });
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't change the avatar. Check the connection."), { id: "avatar" });
    }
  }

  return <BuzzerScreen view={view} team={team} online={online} pending={pending} onBuzz={buzz} onSetAvatar={setAvatar} />;
}
