import { buttonClass } from "@/components/ui/button.tsx";
import { otherTeam } from "@/games/survey-says/types.ts";
import { ActionBar } from "./action-bar.tsx";
import { AnswerKey } from "./answer-key.tsx";
import { teamName, type PanelProps } from "./console-types.ts";
import { QuestionCard } from "./question-card.tsx";
import { TeamTag } from "./team-tag.tsx";

/** The face-off winner chooses: play the board, or pass it to the other team. */
export function PlayOrPassPanel({ s, run }: PanelProps) {
  const r = s.round!;
  const w = r.faceoffWinner!;
  const q = s.pack.main[r.index];
  return (
    <>
      <QuestionCard text={q.prompt} badge={{ text: "Visible to players", tone: "brand" }}>
        <AnswerKey q={q} revealed={r.revealed} />
      </QuestionCard>
      <ActionBar
        hint={
          <>
            <TeamTag s={s} team={w} /> won the face-off. Ask them: play or pass?
          </>
        }
      >
        <button type="button" className={buttonClass("secondary")} onClick={() => run({ type: "faceoffOverride", team: otherTeam(w) })}>
          Ruling: {teamName(s, otherTeam(w))} won instead
        </button>
        <button type="button" className={buttonClass("accent", "lg")} onClick={() => run({ type: "playOrPass", choice: "pass" })}>
          Pass
        </button>
        <button type="button" className={buttonClass("primary", "lg")} onClick={() => run({ type: "playOrPass", choice: "play" })}>
          Play
        </button>
      </ActionBar>
    </>
  );
}
