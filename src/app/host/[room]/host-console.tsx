"use client";

import { use, useState } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { useConnectionToast } from "@/features/game/use-connection-toast.ts";
import { useHostRoom } from "@/features/game/use-host-room.ts";
import { UndoContext, UndoStrip } from "@/features/host-console/action-bar.tsx";
import { BuzzCard } from "@/features/host-console/buzz-card.tsx";
import { ClockCard } from "@/features/host-console/clock-card.tsx";
import { ConsoleHeader } from "@/features/host-console/console-header.tsx";
import type { Run } from "@/features/host-console/console-types.ts";
import { GameOverDialog } from "@/features/host-console/final-panel.tsx";
import { InviteCard } from "@/features/host-console/invite-card.tsx";
import { NoAccess } from "@/features/host-console/no-access.tsx";
import { showRejection } from "@/features/host-console/show-rejection.ts";
import { StagePanel } from "@/features/host-console/stage-panel.tsx";
import { TeamsCard } from "@/features/host-console/teams-card.tsx";
import { ToolsPanel } from "@/features/host-console/tools-panel.tsx";

/**
 * The host console: the sticky header and scoreboard, the stage's cards with
 * its action bar pinned under the thumb, and the side column (buzzers, clock,
 * teams, invite, tools). On a phone the live buzz and clock cards sit above
 * the board; on a laptop they move to the right-hand column.
 */
export default function HostConsole({ params }: { params: Promise<{ room: string }> }) {
  const { room } = use(params);
  const { result, online, send, release, serverNow } = useHostRoom(room);
  useConnectionToast(online, "Reconnecting. Controls are paused.");
  const [busy, setBusy] = useState(false);

  if (!result) return <LoadingScreen label="Connecting to your room" />;
  if (result.status !== "ok") return <NoAccess status={result.status} room={room} />;

  const view = result.view;
  const s = view.state;
  const lobby = s.stage === "lobby";
  const run: Run = async (cmd) => {
    setBusy(true);
    const ack = await send(cmd, s.stageId);
    setBusy(false);
    if (!ack.ok) showRejection(ack);
    return ack.ok;
  };

  return (
    <main className="felt-table min-h-dvh">
      <ConsoleHeader view={view} online={online} run={run} />
      <div className="mx-auto grid w-full max-w-[1280px] items-start gap-4 p-3 [grid-template-areas:'live'_'stage'_'side'] sm:p-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[auto_1fr] lg:[grid-template-areas:'stage_live'_'stage_side']">
        <fieldset disabled={busy || !online} className="contents">
          <UndoContext value={<UndoStrip s={s} run={run} />}>
            <div className="flex min-w-0 flex-col gap-4 [grid-area:stage]">
              <StagePanel view={view} run={run} release={release} serverNow={serverNow} />
            </div>
          </UndoContext>
          <div className="flex min-w-0 flex-col gap-4 [grid-area:live] empty:hidden">
            <BuzzCard s={s} run={run} />
            <ClockCard s={s} run={run} serverNow={serverNow} />
          </div>
          <aside className="flex min-w-0 flex-col gap-4 [grid-area:side]">
            {/* The lobby panel shows the teams and invite itself, as numbered steps. */}
            {!lobby && <TeamsCard view={view} release={release} />}
            {!lobby && <InviteCard s={s} />}
            <ToolsPanel s={s} run={run} />
          </aside>
        </fieldset>
      </div>
      {s.stage === "final" && <GameOverDialog s={s} />}
    </main>
  );
}
