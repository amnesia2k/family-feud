"use client";

import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { notify } from "@/components/toast.tsx";
import { Button } from "@/components/ui/button.tsx";
import { PhoneShell } from "@/components/ui/phone-shell.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import { api } from "../../../../convex/_generated/api";
import { QUICK_POLL_ID } from "../plugin.ts";

/** Starts a Quick Poll room. Dev only; the page around it 404s in production. */
export function QuickPollSetup() {
  const router = useRouter();
  const create = useMutation(api.rooms.create);
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    try {
      const r = await create({ gameId: QUICK_POLL_ID, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
      router.push(`/host/${r.roomId}`);
    } catch (e) {
      notify.error(errorMessage(e, "Couldn't start the game."));
      setBusy(false);
    }
  }

  return (
    <PhoneShell>
      <div className="flex flex-col gap-4 text-center">
        <h1 className="font-display text-3xl font-bold">Quick Poll</h1>
        <p className="text-muted">A test game for the platform: ask a question, phones vote, the board reveals the tally. It needs PARTYDECK_DEV_GAMES=1 on the Convex deployment.</p>
        <Button size="lg" onClick={start} loading={busy} loadingLabel="Starting…">
          Start a poll room
        </Button>
      </div>
    </PhoneShell>
  );
}
