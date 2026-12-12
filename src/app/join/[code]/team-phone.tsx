"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { BuzzerScreen } from "@/components/buzzer-screen.tsx";
import { TEAM_FILL } from "@/components/board.tsx";
import { notify } from "@/components/toast.tsx";
import { clearTeamPass, saveTeamPass, useTeamPass } from "@/features/game/team-token.ts";
import { errorMessage } from "@/features/game/to-ack.ts";
import { useTeamRoom } from "@/features/game/use-team-room.ts";
import type { TeamId } from "@/shared/types.ts";
import { api } from "../../../../convex/_generated/api";
import { useApplyLook } from "@/features/theme/look.ts";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

type ClaimBody = { name: string } | { team: TeamId };

export default function TeamPhone({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const pass = useTeamPass(code);
  // Live: the slot list updates the moment the other team joins or leaves.
  const info = useQuery(api.teams.joinInfo, pass === undefined ? "skip" : { code, token: pass?.token });
  useApplyLook(info?.look);
  const claimSlot = useMutation(api.teams.claim);
  const [claiming, setClaiming] = useState<TeamId | "new" | null>(null);
  // A team name typed on /join arrives as ?team=…; join with it straight away.
  const preset = (useSearchParams().get("team") ?? "").trim().slice(0, 30);
  const [teamName, setTeamName] = useState(preset);
  const autoJoined = useRef(false);

  /**
   * Ask for a team slot, with a toast from "Joining…" to the result. Touches
   * no React state, so the auto-join effect below can call it too.
   */
  async function requestJoin(body: ClaimBody) {
    const name = "name" in body ? body.name : info?.teams[body.team].name;
    const id = notify.loading("Joining the game…");
    try {
      const r = await claimSlot({ code, ...body });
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
    if (!free.some((t) => !info.teams[t].named) && !(info.stage === "lobby" && free.length > 0)) return;
    autoJoined.current = true;
    void requestJoin({ name: preset });
  });

  if (info === null) {
    return (
      <Shell>
        <h1 className="font-display text-3xl font-black">Can&apos;t find that game</h1>
        <p className="text-muted">No game uses the code {code.toUpperCase()}. Check the code on the TV.</p>
        <Link href="/join" className="btn-primary w-full">
          Try another code
        </Link>
      </Shell>
    );
  }
  if (!info) {
    return <LoadingScreen label={`Looking up game ${code}`} />;
  }

  if (pass && info.yourTeam) return <Buzzer roomId={pass.roomId} token={pass.token} team={info.yourTeam} />;

  // This phone had a slot, but the host released it.
  if (pass && !info.yourTeam) {
    return (
      <Shell>
        <div className="w-full rounded-2xl bg-line px-4 py-3 font-display text-xl font-black">Signed out</div>
        <h1 className="font-display text-3xl font-black">This phone was released</h1>
        <p className="text-muted">The moderator freed this team slot. Rejoin to keep playing.</p>
        <button className="btn-primary w-full" onClick={() => clearTeamPass(code)}>
          Rejoin
        </button>
      </Shell>
    );
  }

  const free = (["A", "B"] as const).filter((t) => !info.teams[t].claimed);
  const rejoin = free.filter((t) => info.teams[t].named);
  const lobby = info.stage === "lobby";
  const canCreate = free.some((t) => !info.teams[t].named) || (lobby && free.length > 0);
  const joined = (["A", "B"] as const).filter((t) => info.teams[t].claimed && info.teams[t].named);

  if (free.length === 0) {
    return (
      <Shell>
        <p className="label">Game {info.code}</p>
        <h1 className="font-display text-3xl font-black">This game is full</h1>
        <p className="text-muted">
          {info.teams.A.name} and {info.teams.B.name} have both joined. If your team&apos;s phone stopped working, ask the moderator to release it. This page
          updates by itself.
        </p>
      </Shell>
    );
  }

  return (
    <Shell>
      <p className="label">Game {info.code}</p>
      {canCreate && (
        <form
          className="flex w-full flex-col gap-4 text-left"
          onSubmit={(e) => {
            e.preventDefault();
            if (teamName.trim()) void claim({ name: teamName });
          }}
        >
          <h1 className="text-center font-display text-3xl font-black">Name your team</h1>
          <p className="text-center text-muted">This phone becomes your team&apos;s buzzer. Use one phone per team.</p>
          <div>
            <label className="label" htmlFor="team-name">
              Team name
            </label>
            <input
              id="team-name"
              className="input text-lg font-semibold"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              maxLength={30}
              placeholder="The Smiths"
              autoComplete="off"
              autoFocus
              enterKeyHint="go"
            />
          </div>
          {joined.length > 0 && (
            <p className="text-sm text-muted">
              Already joined: <strong className="text-ink">{joined.map((t) => info.teams[t].name).join(", ")}</strong>
            </p>
          )}
          <button className="btn-primary w-full text-lg" disabled={!teamName.trim() || claiming !== null}>
            {claiming === "new" ? "Joining…" : "Join game"}
          </button>
        </form>
      )}
      {rejoin.length > 0 && (
        <div className="flex w-full flex-col gap-3">
          {canCreate ? (
            <p className="text-sm font-semibold text-muted">Lost your phone? Rejoin your team:</p>
          ) : (
            <>
              <h1 className="font-display text-3xl font-black">Rejoin your team</h1>
              <p className="text-muted">The moderator released this team&apos;s buzzer. Tap your team to take it over.</p>
            </>
          )}
          {rejoin.map((t) => (
            <button key={t} disabled={claiming !== null} onClick={() => claim({ team: t })} className={`${t === "A" ? "btn-primary" : "btn-accent"} w-full flex-col !gap-0.5 text-xl`}>
              <span className="line-clamp-2 break-words">{info.teams[t].name}</span>
              <span className="font-sans text-sm font-semibold">{claiming === t ? "Joining…" : "Rejoin as this team"}</span>
            </button>
          ))}
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-page">
      <ModeToggle className="mode-toggle-floating" />
      <div className="auth-card team-card items-center text-center">{children}</div>
    </main>
  );
}

function Buzzer({ roomId, token, team }: { roomId: string; token: string; team: TeamId }) {
  const { result, online, buzz: sendBuzz } = useTeamRoom(roomId, token, team);
  const [pending, setPending] = useState(false);

  if (result?.status === "revoked" || result?.status === "notFound") {
    return (
      <Shell>
        <div className={`w-full rounded-2xl px-4 py-3 font-display text-xl font-black ${TEAM_FILL[team]}`}>Signed out</div>
        <h1 className="font-display text-3xl font-black">This phone was released</h1>
        <p className="text-muted">The moderator freed this team slot. Rejoin to keep playing.</p>
      </Shell>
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

  return <BuzzerScreen view={view} team={team} online={online} pending={pending} onBuzz={buzz} />;
}
