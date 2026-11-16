"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function JoinPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <main className="flex min-h-dvh flex-col">
      <header className="surface-dark bg-royal px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 text-white">
        <Link href="/" className="font-display text-lg font-black">
          Family Feud
        </Link>
        <h1 className="mt-3 font-display text-4xl font-black">Join a game</h1>
        <p className="mt-1">Enter the code shown on the big screen.</p>
      </header>
      <form
        className="mx-auto flex w-full max-w-md flex-col gap-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (c) router.push(`/join/${encodeURIComponent(c)}`);
        }}
      >
        <label className="label" htmlFor="code">
          Game code
        </label>
        <input
          id="code"
          className="input text-center font-display !text-4xl font-black tracking-[0.3em] uppercase"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/[^a-z0-9]/gi, "").slice(0, 8))}
          placeholder="ABCDE"
          autoCapitalize="characters"
          autoComplete="off"
        />
        <button className="btn-primary w-full text-lg" disabled={code.trim().length < 4}>
          Join
        </button>
      </form>
    </main>
  );
}
