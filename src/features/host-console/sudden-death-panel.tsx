import type { ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { faceoffAnswering } from "@/games/survey-says/types.ts";
import type { Question } from "@/games/survey-says/types.ts";
import { ActionBar } from "./action-bar.tsx";
import type { PanelProps } from "./console-types.ts";
import { PromptToggle, QuestionCard, promptBadge, type QuestionBadge } from "./question-card.tsx";
import { SdQuestionForm } from "./sd-question-form.tsx";
import { TeamTag } from "./team-tag.tsx";

/** The tie-breaker: one question, buzz in, only the No. 1 answer counts. */
export function SuddenDeathPanel({ s, run }: PanelProps) {
  const sd = s.suddenDeath!;
  const q = s.pack.suddenDeath[sd.questionIndex] as Question | undefined;
  const fo = sd.faceoff;
  const answering = faceoffAnswering(fo);
  const shown = sd.promptShown !== false;
  const hint = sd.winner ? (
    <>
      <TeamTag s={s} team={sd.winner} /> win Sudden Death{sd.awardedPoints ? ` (+${sd.awardedPoints})` : ""}!
    </>
  ) : sd.exhausted ? (
    q
      ? "The prepared questions are used up. Sudden Death keeps going: write another question below."
      : "This pack has no Sudden Death questions. Write one below to start the tie-breaker."
  ) : answering ? (
    <>
      Judge <TeamTag s={s} team={answering} />: did they name the No. 1 answer?
    </>
  ) : fo.open ? (
    "Buzzers are open. Waiting for a team to buzz in…"
  ) : fo.resets > 0 ? (
    "Both missed. Call up the next pair, read the same question again, and open the buzzers."
  ) : shown ? (
    "The question is on the TV. Open the buzzers. Only the No. 1 answer counts."
  ) : (
    "Read the question aloud, then show it on the TV and open the buzzers. Only the No. 1 answer counts."
  );
  const hasNext = sd.questionIndex + 1 < s.pack.suddenDeath.length;
  return (
    <>
      {sd.exhausted && !sd.winner ? (
        <SdQuestionForm run={run} />
      ) : (
        q && (
          <SuddenDeathQuestion q={q} index={sd.questionIndex} total={s.pack.suddenDeath.length} badge={sd.winner ? undefined : promptBadge(shown)}>
            {!sd.winner && <PromptToggle shown={shown} run={run} />}
          </SuddenDeathQuestion>
        )
      )}
      <ActionBar hint={hint}>
        {sd.winner ? (
          <button type="button" className={buttonClass("primary", "lg")} onClick={() => run({ type: "next" })}>
            {s.pack.fastMoney.length > 0 ? "Go to Fast Money" : "Finish game"}
          </button>
        ) : sd.exhausted ? null : answering ? (
          <>
            <button type="button" className={buttonClass("danger", "lg")} onClick={() => run({ type: "sdJudge", hit: false })}>
              ✕ Miss
            </button>
            <button type="button" className={buttonClass("primary", "lg")} onClick={() => run({ type: "sdJudge", hit: true })}>
              ✓ No. 1 answer
            </button>
          </>
        ) : (
          <>
            {!fo.open && !fo.buzzed && (
              <button type="button" className={buttonClass("secondary")} onClick={() => run({ type: "sdNextQuestion" })}>
                {hasNext ? "Use another question" : "Write a new question"}
              </button>
            )}
            {!shown && (
              <button type="button" className={buttonClass("accent", "lg")} onClick={() => run({ type: "showQuestion", visible: true })}>
                <SiteIcon name="tv" className="h-5 w-5" /> Show question on TV
              </button>
            )}
            <button type="button" className={fo.open || !shown ? buttonClass("secondary") : buttonClass("primary", "lg")} onClick={() => run({ type: "openBuzzers" })}>
              <SiteIcon name="bolt" className="h-5 w-5" /> {fo.open ? "Reopen buzzers" : "Open buzzers"}
            </button>
          </>
        )}
      </ActionBar>
    </>
  );
}

/** The Sudden Death question with only its No. 1 answer: nothing else scores. */
function SuddenDeathQuestion({ q, index, total, badge, children }: { q: Question; index: number; total: number; badge?: QuestionBadge; children?: ReactNode }) {
  const top = q.answers[0];
  return (
    <QuestionCard label={`Sudden Death · reserve ${index + 1} of ${total} · No. 1 only`} text={q.prompt} badge={badge ?? { text: "No. 1 only", tone: "accent" }}>
      {children}
      <div className="flex min-h-16 items-center gap-3 rounded-[var(--radius-control)] border-2 border-brand bg-brand-wash px-3 py-2 sm:px-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand font-display text-lg font-bold text-on-brand">1</span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg leading-snug font-semibold break-words">{top.label}</span>
          {top.aliases.length > 0 && <span className="block text-sm text-muted">also: {top.aliases.join(", ")}</span>}
        </span>
        <span className="shrink-0 font-display text-xl font-bold tabular">
          {top.points}
          <span className="ml-0.5 text-xs text-muted">pts</span>
        </span>
      </div>
    </QuestionCard>
  );
}
