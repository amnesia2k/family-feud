"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteIcon } from "@/components/site-icon";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

export default function JoinPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [team, setTeam] = useState("");
  return (
    <main className="auth-page">
      <ModeToggle className="mode-toggle-floating" />
      <form
        className="auth-card"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (!c) return;
          const name = team.trim();
          router.push(`/join/${encodeURIComponent(c)}${name ? `?team=${encodeURIComponent(name)}` : ""}`);
        }}
      >
        <div className="auth-card-head">
          <SiteIcon name="game" />
          <h1>Join Game</h1>
          <p>Enter your team name and room code to join the fun!</p>
        </div>
        <div>
          <label className="label" htmlFor="team">
            Team name
          </label>
          <input id="team" className="input" value={team} onChange={(e) => setTeam(e.target.value)} placeholder="Enter your team name" maxLength={30} autoComplete="off" />
        </div>
        <div>
          <label className="label" htmlFor="code">
            Room code
          </label>
          <input
            id="code"
            className="input font-mono font-semibold tracking-[0.2em] uppercase placeholder:font-sans placeholder:tracking-normal placeholder:normal-case"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^a-z0-9]/gi, "").slice(0, 8))}
            placeholder="Enter room code"
            autoCapitalize="characters"
            autoComplete="off"
          />
        </div>
        <button className="btn-primary w-full text-lg" disabled={code.trim().length < 4}>
          <SiteIcon name="users" className="h-5 w-5" /> Join Game
        </button>
        <div className="auth-divider" />
        <p className="flex items-center justify-center gap-2 text-muted">
          <SiteIcon name="crown" className="h-4 w-4" /> Want to host your own game?
        </p>
        <Link href="/host" className="btn-secondary -mt-2 w-full">
          Create Game
        </Link>
      </form>
    </main>
  );
}
