import type { GameState } from "@/games/survey-says/types.ts";
import type { HostView } from "@/games/survey-says/views.ts";
import type { Release, Run } from "./console-types.ts";
import { FaceoffPanel } from "./faceoff-panel.tsx";
import { FinalPanel } from "./final-panel.tsx";
import { FmJudgePanel } from "./fm-judge-panel.tsx";
import { FmRevealPanel } from "./fm-reveal-panel.tsx";
import { FmSetupPanel } from "./fm-setup-panel.tsx";
import { FmTurnPanel } from "./fm-turn-panel.tsx";
import { LobbyPanel } from "./lobby-panel.tsx";
import { PlayOrPassPanel } from "./play-or-pass-panel.tsx";
import { PlayPanel } from "./play-panel.tsx";
import { RoundResultPanel } from "./round-result-panel.tsx";
import { SuddenDeathPanel } from "./sudden-death-panel.tsx";

interface StagePanelProps {
  view: HostView;
  run: Run;
  release: Release;
  serverNow: () => number;
}

/** The main column for the current stage: its cards, then its ActionBar. */
export function StagePanel({ view, run, release, serverNow }: StagePanelProps) {
  const s: GameState = view.state;
  switch (s.stage) {
    case "lobby":
      return <LobbyPanel view={view} run={run} release={release} />;
    case "faceoff":
      return <FaceoffPanel s={s} run={run} />;
    case "playOrPass":
      return <PlayOrPassPanel s={s} run={run} />;
    case "play":
    case "steal":
      return <PlayPanel s={s} run={run} />;
    case "roundResult":
      return <RoundResultPanel s={s} run={run} />;
    case "suddenDeath":
      return <SuddenDeathPanel s={s} run={run} />;
    case "fmSetup":
      return <FmSetupPanel s={s} run={run} />;
    case "fmTurn":
      return <FmTurnPanel s={s} run={run} serverNow={serverNow} />;
    case "fmJudge":
      return <FmJudgePanel s={s} run={run} />;
    case "fmReveal":
      return <FmRevealPanel s={s} run={run} />;
    case "final":
      return <FinalPanel />;
  }
}
