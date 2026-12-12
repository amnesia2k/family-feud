import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { gameRules } from "@/games/survey-says/engine.ts";
import { faceoffAnswering } from "@/games/survey-says/types.ts";
import { ActionBar } from "./action-bar.tsx";
import { AnswerKey } from "./answer-key.tsx";
import type { PanelProps } from "./console-types.ts";
import { PromptToggle, QuestionCard, promptBadge } from "./question-card.tsx";
import { TeamTag } from "./team-tag.tsx";

/** The face-off: read the question, open the buzzers, judge what the buzzing team says. */
export function FaceoffPanel({ s, run }: PanelProps) {
  const r = s.round!;
  const q = s.pack.main[r.index];
  const fo = r.faceoff;
  const shown = r.promptShown !== false;
  const answering = faceoffAnswering(fo);
  const downLine = gameRules(s).faceoffAlternateOnDoubleMiss && fo.resets > 0 && fo.buzzed !== null;
  const firstRank = fo.first?.answerId ? q.answers.findIndex((a) => a.id === fo.first!.answerId) + 1 : null;
  const hint = answering ? (
    <>
      Tap the answer <TeamTag s={s} team={answering} /> gave on the board below
      {fo.first && <> (to win they must beat {firstRank ? `No. ${firstRank}` : "a miss"})</>}, or mark it a miss.
      {downLine && !fo.first && <> Both missed, so go down the line, alternating teams, until someone finds an answer.</>}
    </>
  ) : fo.open ? (
    "Buzzers are open. Waiting for a team to buzz in…"
  ) : shown ? (
    "The question is on the TV. Open the buzzers so teams can buzz in."
  ) : (
    "Read the question aloud first. It stays hidden on the TV until you show it, and the phones only show the buzzer."
  );
  return (
    <>
      <QuestionCard label={`Round ${r.index + 1} · ${r.multiplier}× · read aloud`} text={q.prompt} badge={promptBadge(shown)}>
        <PromptToggle shown={shown} run={run} />
        <AnswerKey q={q} revealed={r.revealed} onPick={answering ? (id) => run({ type: "faceoffJudge", answerId: id }) : undefined} verb="They said this" />
      </QuestionCard>
      <ActionBar hint={hint}>
        {answering ? (
          <button type="button" className={buttonClass("danger", "lg")} onClick={() => run({ type: "faceoffJudge", answerId: null })}>
            ✕ Not on the board
          </button>
        ) : (
          <>
            {!shown && (
              <button type="button" className={buttonClass("accent", "lg")} onClick={() => run({ type: "showQuestion", visible: true })}>
                <SiteIcon name="tv" className="h-5 w-5" /> Show question on TV
              </button>
            )}
            <button type="button" className={fo.open || !shown ? buttonClass("secondary") : buttonClass("primary", "lg")} onClick={() => run({ type: "openBuzzers" })}>
              <SiteIcon name="bolt" className="h-5 w-5" /> {fo.open ? "Reopen buzzers (new window)" : "Open buzzers"}
            </button>
          </>
        )}
      </ActionBar>
    </>
  );
}
