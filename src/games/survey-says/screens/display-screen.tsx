"use client";

import { useEffect, useRef, useState } from "react";
import { DisplayStage } from "@/components/display-stage.tsx";
import { useDisplayRoom } from "@/features/game/use-display-room.ts";
import { useJoinLink } from "@/features/game/use-join-link.ts";
import { useServerClock } from "@/features/game/clock.ts";
import { playCue } from "@/lib/sound.ts";
import type { DisplayScreenProps } from "@/platform/shells/screens.ts";
import type { Cue } from "../types.ts";
import type { PublicView } from "../views.ts";

/**
 * Survey Says on the TV: the board, the clock and the cue animations and
 * sounds. The display shell owns the frame and the toolbar.
 */
export default function SurveySaysDisplay({ room, soundOn }: DisplayScreenProps) {
  const { result, serverNow } = useDisplayRoom(room);
  const view: PublicView | null = result?.status === "ok" ? result.view : null;
  const cue = useCueEffects(view?.cue ?? null, soundOn);
  const now = useServerClock(view?.fastMoney?.status === "running" || view?.clock?.deadline != null, serverNow);
  const join = useJoinLink(view?.code);
  // The shell only renders this once the room has loaded.
  if (!view) return null;
  return <DisplayStage view={view} now={now} join={join} cue={cue} />;
}

/** Plays a sound and returns the cue to animate whenever the cue id changes. */
function useCueEffects(cue: Cue | null, soundOn: boolean): Cue | null {
  const seen = useRef<number | null>(null);
  const [active, setActive] = useState<Cue | null>(null);
  const latest = useRef({ cue, soundOn });
  useEffect(() => {
    latest.current = { cue, soundOn };
  });
  const cueId = cue?.id ?? null;
  useEffect(() => {
    const current = latest.current.cue;
    if (cueId === null || !current) return;
    if (seen.current === null) {
      seen.current = cueId; // don't replay the cue that was current when the page loaded
      return;
    }
    if (cueId === seen.current) return;
    seen.current = cueId;
    if (latest.current.soundOn) playCue(current.kind);
    const show = setTimeout(() => setActive(current), 0);
    const hide = setTimeout(() => setActive(null), 1400);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [cueId]);
  return active;
}
