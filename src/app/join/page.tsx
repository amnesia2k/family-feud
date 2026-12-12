"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { notify } from "@/components/toast.tsx";
import { buttonClass } from "@/components/ui/button.tsx";
import { CodeTilesInput } from "@/components/ui/code-tiles-input.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";

/** Room codes are 5 characters (ROOM_CODE_LENGTH in convex/model/tokens.ts). */
const CODE_LENGTH = 5;
/** Matches the claim mutation's name limit, so a typed name is never cut short there. */
const TEAM_NAME_MAX = 30;

export default function JoinPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [team, setTeam] = useState("");

  return (
    <PhoneShell>
      <form
        noValidate
        className="flex w-full flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (c.length !== CODE_LENGTH) {
            notify.warning("Check the room code", { description: `It's the ${CODE_LENGTH} letters on the TV.`, id: "join-code" });
            return;
          }
          const name = team.trim();
          router.push(`/join/${encodeURIComponent(c)}${name ? `?team=${encodeURIComponent(name)}` : ""}`);
        }}
      >
        <div className="text-center">
          <h1 className="font-display text-4xl leading-tight font-bold text-balance">Join the game</h1>
          <p id="room-code-hint" className="mt-1 text-lg text-muted">
            Type the {CODE_LENGTH} letters on the TV.
          </p>
        </div>

        <div className="flex flex-col items-center gap-2">
          <label htmlFor="room-code" className="sr-only">
            Room code
          </label>
          <CodeTilesInput id="room-code" value={code} onChange={setCode} length={CODE_LENGTH} describedBy="room-code-hint" autoFocus />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="team" className="label">
            Team name <span className="font-normal text-muted">(optional, you can add it next)</span>
          </label>
          <input
            id="team"
            className="input min-h-14 border-2 text-lg font-semibold"
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            placeholder="The Smiths"
            maxLength={TEAM_NAME_MAX}
            autoComplete="off"
            enterKeyHint="go"
          />
        </div>

        <button type="submit" className={buttonClass("primary", "lg", "w-full")}>
          Join game
        </button>
      </form>

      <div className="mt-8 flex flex-col items-center gap-2 border-t-2 border-dashed border-line pt-6 text-center">
        <p className="text-muted">Want to host your own game?</p>
        <Link href="/host" className={buttonClass("secondary", "md", "w-full")}>
          Create a game
        </Link>
      </div>
    </PhoneShell>
  );
}
