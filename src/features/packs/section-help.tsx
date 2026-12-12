import type { ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";
import type { Section } from "@/games/survey-says/pack.ts";
import { DEFAULT_RULES, ROUND_LIMITS, RULE_PRESETS, RULES } from "@/games/survey-says/rules.ts";

/** What each section is for. Every number comes from the rules, so the help can't drift. */
const HELP: Record<Section, ReactNode> = {
  main: (
    <>
      One board per round, up to {ROUND_LIMITS.max}. Every question has {RULES.minAnswers} to {RULES.maxAnswers} answers; leave spare rows empty if a question has fewer. The moderator sets the rounds,
      multipliers and target for each game: {RULE_PRESETS.map((p) => `${p.name} plays ${p.rules.multipliers.length}`).join(", ")}. Extra boards go unused, so writing{" "}
      {Math.max(...RULE_PRESETS.map((p) => p.rules.multipliers.length))} or more fits every preset.
    </>
  ),
  suddenDeath: (
    <>
      <strong>Optional.</strong> Tie-breaker questions used when nobody reaches the target after the main rounds. Only the No. 1 answer counts, so each needs a clear top answer. Leave this empty if
      you like: Sudden Death still happens when it&apos;s needed, and the moderator writes a question on the spot. The same happens if every prepared question is missed.
    </>
  ),
  fastMoney: (
    <>
      <strong>Optional.</strong> Exactly {RULES.fastMoneyQuestions} questions, asked to both players in order. Raw counts with no multiplier. The team needs the Fast Money target combined (
      <strong>{DEFAULT_RULES.fastMoneyTarget}</strong> by default). Leave this empty to end the game when a team wins. Blank questions are ignored.
    </>
  ),
};

export function SectionHelp({ section }: { section: Section }) {
  return (
    <p className="flex items-start gap-3 rounded-[var(--radius-panel)] border-2 border-dashed border-line p-4 text-sm text-pretty text-muted">
      <SiteIcon name="help" className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
      <span>{HELP[section]}</span>
    </p>
  );
}
