"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteIcon } from "@/components/site-icon";

export default function JoinPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <main className="auth-page">
      <form
        className="auth-card"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (c) router.push(`/join/${encodeURIComponent(c)}`);
        }}
      >
        <div className="auth-card-head">
          <SiteIcon name="crown" />
          <h1>Join a game</h1>
          <p>Enter the code shown on the big screen.</p>
        </div>
        <div>
          <label className="label !text-ink" htmlFor="code">
            Room code
          </label>
          <input
            id="code"
            className="input text-center font-mono !text-3xl font-bold tracking-[0.3em] uppercase"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^a-z0-9]/gi, "").slice(0, 8))}
            placeholder="ABCDE"
            autoCapitalize="characters"
            autoComplete="off"
          />
        </div>
        <button className="btn-primary w-full text-lg" disabled={code.trim().length < 4}>
          Join game
        </button>
        <p className="text-center text-muted">Want to host your own game?</p>
        <Link href="/host" className="-mt-3 text-center font-display font-semibold text-royal">
          Create a game
        </Link>
        <div className="auth-divider" />
        <Link href="/" className="btn-secondary w-full">
          <SiteIcon name="back" className="h-5 w-5" /> Back to home
        </Link>
      </form>
    </main>
  );
}
