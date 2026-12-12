"use client";

import { SiteIcon } from "@/components/site-icon";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import type { GameState } from "@/games/survey-says/types.ts";
import { CARD_CLASS } from "./console-types.ts";
import { useBoardUrl, useCopy } from "./use-copy.ts";

/** The room code, the QR while a team is still missing, and the join and board links to copy. */
export function JoinShare({ s, showQr }: { s: GameState; showQr: boolean }) {
  const join = useJoinLink(s.code);
  const boardUrl = useBoardUrl(s.roomId);
  const { copied, copy } = useCopy();
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <RoomCode code={s.code} />
      {showQr && join?.qrSvg && (
        <div className="rounded-[var(--radius-panel)] border-2 border-line bg-paper p-2">
          <div className="h-40 w-40 [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: join.qrSvg }} />
        </div>
      )}
      <div className="grid w-full gap-2 sm:grid-cols-2">
        {join && (
          <button type="button" className="pill justify-center" onClick={() => copy(join.joinUrl, "join")}>
            <SiteIcon name="copy" /> {copied === "join" ? "Copied!" : "Copy join link"}
          </button>
        )}
        <button type="button" className="pill justify-center" onClick={() => copy(boardUrl, "board")}>
          <SiteIcon name="link" /> {copied === "board" ? "Copied!" : "Copy TV board link"}
        </button>
      </div>
    </div>
  );
}

/** Invite and links, in the side column once the game is under way. */
export function InviteCard({ s }: { s: GameState }) {
  const waiting = !s.teams.A.claimed || !s.teams.B.claimed;
  return (
    <section id="invite" className={`${CARD_CLASS} scroll-mt-40`}>
      <h3 className="font-display text-lg font-bold">{waiting ? "Waiting for teams: share to invite" : "Room and board links"}</h3>
      <JoinShare s={s} showQr={waiting} />
      <p className="text-center text-sm text-muted">
        Pack: {s.pack.name}
        {s.pack.practice ? " (practice counts)" : ""}
      </p>
    </section>
  );
}
