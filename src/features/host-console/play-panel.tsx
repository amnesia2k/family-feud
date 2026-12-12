import { buttonClass } from "@/components/ui/button.tsx";
import type { TeamId } from "@/games/survey-says/types.ts";
import { ActionBar } from "./action-bar.tsx";
import { AnswerKey } from "./answer-key.tsx";
import type { PanelProps } from "./console-types.ts";
import { QuestionCard } from "./question-card.tsx";
import { TeamTag } from "./team-tag.tsx";

/** Strikes that end a team's control of the board. */
const MAX_STRIKES = 3;

/** The controlling team answering (play) or the other team's single steal guess (steal). */
export function PlayPanel({ s, run }: PanelProps) {
  const r = s.round!;
  const q = s.pack.main[r.index];
  const steal = s.stage === "steal";
  const stealer: TeamId = r.control === "A" ? "B" : "A";
  const base = r.scored.reduce((n, id) => n + (q.answers.find((a) => a.id === id)?.points ?? 0), 0);
  return (
    <>
      <QuestionCard text={q.prompt} badge={{ text: "Visible to players", tone: "brand" }}>
        <AnswerKey
          q={q}
          revealed={r.revealed}
          onPick={(id) => run(steal ? { type: "stealJudge", answerId: id } : { type: "reveal", answerId: id })}
          verb={steal ? "Steal with this" : "Reveal"}
        />
      </QuestionCard>
      <ActionBar
        hint={
          steal ? (
            <>
              <TeamTag s={s} team={stealer} /> get one guess to steal. Tap their answer on the board, or mark the steal failed.
            </>
          ) : (
            <>
              <TeamTag s={s} team={r.control!} /> are playing. Tap answers on the board to reveal them. Use Strike for a wrong answer.
            </>
          )
        }
        status={
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2">
              <span className="text-muted">Strikes</span>
              <span className="flex gap-1" role="img" aria-label={`${Math.min(r.strikes, MAX_STRIKES)} of ${MAX_STRIKES} strikes`}>
                {Array.from({ length: MAX_STRIKES }, (_, i) => (
                  <span
                    key={i}
                    className={`grid h-8 w-8 place-items-center rounded-[var(--radius-control)] border-2 font-display text-lg font-bold ${i < r.strikes ? "border-strike bg-strike-tint text-strike" : "border-line text-line"}`}
                  >
                    ✕
                  </span>
                ))}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className="text-muted">Round pot</span>
              <span className="badge-accent tabular">
                {base * r.multiplier} pts{r.multiplier > 1 ? ` (${base} × ${r.multiplier})` : ""}
              </span>
            </span>
          </div>
        }
      >
        {steal ? (
          <button type="button" className={buttonClass("danger", "lg")} onClick={() => run({ type: "stealJudge", answerId: null })}>
            ✕ Steal fails
          </button>
        ) : (
          <button type="button" className={buttonClass("danger", "lg")} onClick={() => run({ type: "strike" })}>
            ✕ Wrong answer (strike {r.strikes + 1}/3)
          </button>
        )}
      </ActionBar>
    </>
  );
}
