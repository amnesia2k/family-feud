import { buttonClass } from "@/components/ui/button.tsx";
import { gameRules, roundCount } from "@/games/survey-says/engine.ts";
import { ActionBar } from "./action-bar.tsx";
import { AnswerKey } from "./answer-key.tsx";
import { teamName, type PanelProps } from "./console-types.ts";
import { QuestionCard } from "./question-card.tsx";
import { TeamTag } from "./team-tag.tsx";

/** The pot is awarded: optionally show the rest of the board, then move the show on. */
export function RoundResultPanel({ s, run }: PanelProps) {
  const r = s.round!;
  const q = s.pack.main[r.index];
  const hidden = q.answers.filter((a) => !r.revealed.includes(a.id)).length;
  const hasFm = s.pack.fastMoney.length > 0;
  const rounds = roundCount(s);
  const moreRounds = r.index + 1 < rounds;
  // Reached the target with rounds left: the host decides whether to play on.
  const canPlayOn = !!s.winner && moreRounds && gameRules(s).canPlayOnAfterTarget;
  const nextLabel = s.winner
    ? hasFm
      ? `End main game: ${teamName(s, s.winner)} to Fast Money`
      : `End game: ${teamName(s, s.winner)} win`
    : moreRounds
      ? `Start round ${r.index + 2} face-off`
      : "Start Sudden Death";
  return (
    <>
      <QuestionCard text={q.prompt} badge={{ text: "Round complete", tone: "accent" }}>
        <AnswerKey q={q} revealed={r.revealed} onPick={hidden > 0 ? (id) => run({ type: "revealRemaining", answerId: id }) : undefined} verb="Show on board" />
      </QuestionCard>
      <ActionBar
        hint={
          <>
            <TeamTag s={s} team={r.awardedTo!} /> won <strong className="tabular">{r.awardedPoints}</strong> points{r.steal?.answerId ? " with a steal!" : "."}
            {s.winner && (
              <span className="mt-1 block font-semibold text-success">
                ✓ {teamName(s, s.winner)} {s.winner === r.awardedTo ? "reached" : "lead past"} {gameRules(s).target}.{" "}
                {canPlayOn
                  ? `Ask the room: end the main game now${hasFm ? " and go to Fast Money" : ""}, or play round ${r.index + 2}? If you play on, the higher score after round ${rounds} wins.`
                  : hasFm
                    ? "They play Fast Money."
                    : "They win the game."}
              </span>
            )}
            {hidden > 0 && <span className="mt-1 block text-muted">Optional: show the rest of the board for the room. No points.</span>}
          </>
        }
      >
        {hidden > 0 && (
          <button type="button" className={buttonClass("secondary")} onClick={() => run({ type: "revealRemaining" })}>
            Show all answers
          </button>
        )}
        {canPlayOn && (
          <button type="button" className={buttonClass("accent", "lg")} onClick={() => run({ type: "playOn" })}>
            Play on: round {r.index + 2}
          </button>
        )}
        <button type="button" className={buttonClass("primary", "lg")} onClick={() => run({ type: "next" })}>
          {nextLabel}
        </button>
      </ActionBar>
    </>
  );
}
