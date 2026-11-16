"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { BuzzerScreen } from "@/components/buzzer-screen.tsx";
import { TEAM_FILL } from "@/components/board.tsx";
import { api, useGameSocket } from "@/lib/client.ts";
import type { TeamId } from "@/shared/types.ts";
import type { TeamView } from "@/shared/views.ts";

interface JoinInfo {
  roomId: string;
  code: string;
  yourTeam: TeamId | null;
  stage: string;
  teams: Record<TeamId, { name: string; claimed: boolean; named: boolean }>;
}

export default function TeamPhone({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const [info, setInfo] = useState<JoinInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState<TeamId | "new" | null>(null);
  // A team name typed on /join arrives as ?team=…; join with it straight away.
  const preset = (useSearchParams().get("team") ?? "").trim().slice(0, 30);
  const [teamName, setTeamName] = useState(preset);
  const autoJoined = useRef(false);

  const refresh = useCallback(() => {
    api<JoinInfo>(`/api/join/${encodeURIComponent(code)}`).then(
      (i) => {
        setInfo(i);
        setError(null);
        // A name typed on /join: join with it once, if a new-team slot is open.
        if (!i.yourTeam && preset && !autoJoined.current) {
          const free = (["A", "B"] as const).filter((t) => !i.teams[t].claimed);
          if (free.some((t) => !i.teams[t].named) || (i.stage === "lobby" && free.length > 0)) {
            autoJoined.current = true;
            void claim({ name: preset });
          }
        }
      },
      (e: Error) => setError(e.message),
    );
    // claim is hoisted; preset never changes for this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Poll the slot list while choosing so taken slots update quickly.
  useEffect(() => {
    if (!info || info.yourTeam) return;
    const id = setInterval(refresh, 2500);
    return () => clearInterval(id);
  }, [info, refresh]);

  /** Join as a new team (with a name) or rejoin an existing named team. */
  async function claim(body: { name: string } | { team: TeamId }) {
    setClaiming("team" in body ? body.team : "new");
    try {
      const r = await api<{ team: TeamId }>(`/api/join/${encodeURIComponent(code)}/claim`, { method: "POST", body });
      setInfo((i) => (i ? { ...i, yourTeam: r.team } : i));
    } catch (e) {
      setError((e as Error).message);
      refresh();
    } finally {
      setClaiming(null);
    }
  }

  if (error && !info) {
    return (
      <Shell>
        <h1 className="font-display text-3xl font-black">Can&apos;t find that game</h1>
        <p className="text-muted">{error}</p>
        <Link href="/join" className="btn-primary w-full">
          Try another code
        </Link>
      </Shell>
    );
  }
  if (!info) {
    return (
      <Shell>
        <p className="text-muted">Looking up game {code}…</p>
      </Shell>
    );
  }

  if (!info.yourTeam) {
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
            {info.teams.A.name} and {info.teams.B.name} have both joined. If your team&apos;s phone stopped working, ask the moderator to release it, then scan again.
          </p>
          <button className="btn-secondary w-full" onClick={refresh}>
            Check again
          </button>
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
            {error && <p className="alert-error">✕ {error}</p>}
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
                {error && <p className="w-full alert-error">✕ {error}</p>}
              </>
            )}
            {rejoin.map((t) => (
              <button key={t} disabled={claiming !== null} onClick={() => claim({ team: t })} className={`${t === "A" ? "btn-primary" : "btn-gold"} w-full flex-col !gap-0.5 text-xl`}>
                <span className="line-clamp-2 break-words">{info.teams[t].name}</span>
                <span className="font-sans text-sm font-semibold">{claiming === t ? "Joining…" : "Rejoin as this team"}</span>
              </button>
            ))}
          </div>
        )}
      </Shell>
    );
  }

  return <Buzzer roomId={info.roomId} team={info.yourTeam} />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-page">
      <div className="auth-card team-card items-center text-center">{children}</div>
    </main>
  );
}

function Buzzer({ roomId, team }: { roomId: string; team: TeamId }) {
  const { view, status, send } = useGameSocket<TeamView>("team", roomId, (v) => v.revision);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (status === "revoked" || status === "denied") {
    return (
      <Shell>
        <div className={`w-full rounded-2xl px-4 py-3 font-display text-xl font-black ${TEAM_FILL[team]}`}>Signed out</div>
        <h1 className="font-display text-3xl font-black">This phone was released</h1>
        <p className="text-muted">The moderator freed this team slot. Rejoin to keep playing.</p>
        <button className="btn-primary w-full" onClick={() => location.reload()}>
          Rejoin
        </button>
      </Shell>
    );
  }
  if (!view) {
    return (
      <Shell>
        <p className="text-muted">Connecting buzzer…</p>
      </Shell>
    );
  }

  const buzzer = view.stage === "faceoff" ? view.round?.buzzer : view.stage === "suddenDeath" ? view.suddenDeath?.buzzer : null;

  async function buzz() {
    if (!buzzer || !view?.canBuzz || pending) return;
    setPending(true);
    navigator.vibrate?.(60);
    const ack = await send({ type: "buzz", windowId: buzzer.windowId });
    setPending(false);
    setNotice(!ack.ok && ack.code !== "locked" ? (ack.error ?? "Buzz not accepted.") : null);
  }

  return <BuzzerScreen view={view} team={team} online={status === "online"} pending={pending} notice={notice} onBuzz={buzz} />;
}
