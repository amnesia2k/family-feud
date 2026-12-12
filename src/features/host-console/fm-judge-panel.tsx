import { buttonClass } from "@/components/ui/button.tsx";
import { ActionBar } from "./action-bar.tsx";
import { CARD_CLASS, type PanelProps } from "./console-types.ts";
import { fmTotal } from "./fm-total.ts";

/** A judging choice: brand when it is a match, strike when it scores nothing. */
function choiceClass(on: boolean, tone: "brand" | "strike") {
  const picked = tone === "brand" ? "border-brand bg-brand text-on-brand" : "border-strike bg-strike-tint text-strike";
  return `min-h-12 rounded-[var(--radius-control)] border-2 px-3 font-display text-sm font-bold ${on ? picked : "border-line bg-paper hover:border-brand"}`;
}

/** After a turn: match each response to a survey answer, then lock the scores. */
export function FmJudgePanel({ s, run }: PanelProps) {
  const fm = s.fastMoney!;
  const turn = fm.turns[fm.turn];
  return (
    <>
      {turn.responses.map((r, qi) => {
        const q = s.pack.fastMoney[qi];
        if (!r) return null;
        return (
          <section key={qi} className={`${CARD_CLASS} !gap-3`}>
            <div className="flex items-start justify-between gap-3 text-sm text-muted">
              <span>
                <strong className="font-display text-ink">Q{qi + 1}.</strong> {q.prompt}
              </span>
              <span className="font-display text-2xl leading-none font-bold text-ink tabular">{r.points}</span>
            </div>
            <div className="text-lg font-semibold">{r.text || <em className="text-muted">No answer (0)</em>}</div>
            {r.text && (
              <div className="flex flex-wrap gap-2">
                {q.answers.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => run({ type: "fmJudge", question: qi, judgement: "match", answerId: a.id })}
                    className={choiceClass(r.judgement === "match" && r.answerId === a.id, "brand")}
                    aria-pressed={r.judgement === "match" && r.answerId === a.id}
                  >
                    {a.label} {a.points}
                  </button>
                ))}
                <button type="button" onClick={() => run({ type: "fmJudge", question: qi, judgement: "none" })} className={choiceClass(r.judgement === "none", "strike")} aria-pressed={r.judgement === "none"}>
                  No match 0
                </button>
                {fm.turn === 1 && (
                  <button
                    type="button"
                    onClick={() => run({ type: "fmJudge", question: qi, judgement: "duplicate" })}
                    className={choiceClass(r.judgement === "duplicate", "strike")}
                    aria-pressed={r.judgement === "duplicate"}
                  >
                    Duplicate 0
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
      <ActionBar
        hint={
          <>
            Score {fm.players[fm.turn]}&apos;s answers: match each response to a survey entry. Turn total <strong className="tabular">{fmTotal(turn)}</strong>.
          </>
        }
      >
        <button type="button" className={buttonClass("primary", "lg")} onClick={() => run({ type: "fmConfirmJudging" })}>
          Lock scores and reveal
        </button>
      </ActionBar>
    </>
  );
}
