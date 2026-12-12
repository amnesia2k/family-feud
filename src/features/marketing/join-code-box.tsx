"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { notify } from "@/components/toast.tsx";

/** Room codes are 5 characters (ROOM_CODE_LENGTH in convex/model/tokens.ts). */
const CODE_LENGTH = 5;

/** "Got a code?": guests type the code from the TV and go straight to their team's buzzer. */
export function JoinCodeBox() {
  const router = useRouter();
  const [code, setCode] = useState("");

  return (
    <form
      noValidate
      className="flex w-full max-w-md items-center gap-2 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-2 pl-5"
      style={{ boxShadow: "0 var(--piece-edge) 0 var(--color-line)" }}
      onSubmit={(e) => {
        e.preventDefault();
        const clean = code.trim().toUpperCase();
        if (clean.length !== CODE_LENGTH) {
          notify.warning("Check the room code", { description: `It's the ${CODE_LENGTH} letters on the TV.`, id: "join-code" });
          return;
        }
        router.push(`/join/${encodeURIComponent(clean)}`);
      }}
    >
      <label htmlFor="home-room-code" className="sr-only">
        Room code
      </label>
      <input
        id="home-room-code"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, CODE_LENGTH))}
        placeholder="Got a room code?"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="min-w-0 flex-1 bg-transparent font-display text-xl font-bold tracking-[0.2em] uppercase placeholder:font-semibold placeholder:tracking-normal placeholder:normal-case placeholder:text-muted focus:outline-none"
      />
      <button type="submit" className="btn-accent !min-h-12 shrink-0 !rounded-[calc(var(--radius-sheet)-6px)] !px-5">
        Join
      </button>
    </form>
  );
}
