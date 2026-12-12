"use client";

import { RulesEditor } from "@/components/rules-editor.tsx";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { gameRules } from "@/games/survey-says/engine.ts";
import type { HostView } from "@/games/survey-says/views.ts";
import { ActionBar } from "./action-bar.tsx";
import { ConsoleStep } from "./console-step.tsx";
import type { Release, Run } from "./console-types.ts";
import { JoinShare } from "./invite-card.tsx";
import { TeamsCard } from "./teams-card.tsx";

/** Before the first face-off: put the board up, get both teams in, check the rules. */
export function LobbyPanel({ view, run, release }: { view: HostView; run: Run; release: Release }) {
  const s = view.state;
  const ready = s.teams.A.claimed && s.teams.B.claimed;
  return (
    <>
      <ConsoleStep number={1} title="Put the board on the TV" hint="Open it on the laptop or TV browser, then press Fullscreen.">
        <a href={`/display/${s.roomId}`} target="_blank" rel="noopener" className={buttonClass("accent", "lg", "w-full sm:w-auto sm:self-start")}>
          <SiteIcon name="tv" className="h-5 w-5" /> Open TV board
        </a>
      </ConsoleStep>
      <ConsoleStep id="invite" number={2} title="Teams join from their phones" hint="Each team scans the QR code with one phone and types its team name.">
        <JoinShare s={s} showQr={!ready} />
        <TeamsCard view={view} release={release} bare />
      </ConsoleStep>
      <ConsoleStep
        number={3}
        title="Check the rules"
        hint={
          <>
            Pack: {s.pack.name}
            {s.pack.practice ? " (practice counts)" : ""}. Changes apply right away. The rules lock when you start the game.
          </>
        }
      >
        <RulesEditor value={gameRules(s)} onChange={(rules) => void run({ type: "setRules", rules })} packQuestions={s.pack.main.length} />
      </ConsoleStep>
      <ActionBar hint={ready ? "Both teams are in. Start the first face-off when the room is ready." : "Waiting for both teams to join. Put the TV board up so they can scan the QR code."}>
        <button type="button" className={buttonClass("primary", "lg")} disabled={!ready} onClick={() => run({ type: "start" })}>
          <SiteIcon name="play" className="h-5 w-5" /> Start first face-off
        </button>
      </ActionBar>
    </>
  );
}
