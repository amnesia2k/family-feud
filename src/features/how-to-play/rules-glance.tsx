import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE, type TeamSlot } from "@/components/ui/team-palette.ts";
import { DEFAULT_RULES, RULES } from "@/games/survey-says/rules.ts";

const [P1_SECONDS, P2_SECONDS] = DEFAULT_RULES.fastMoneySeconds;
const MULT = DEFAULT_RULES.multipliers;

/** The whole game on one screen. Every number comes from the rules the engine enforces. */
const STAGES: { slot: TeamSlot; title: string; body: string }[] = [
  { slot: 1, title: "Teams", body: "Two teams. Each team uses one phone as its buzzer. The TV show uses five players a side, but the app works with any number." },
  {
    slot: 2,
    title: "Survey",
    body: `Every question is scored as if ${RULES.surveySize} people were asked: each answer is worth one point per person who gave it. A pack can use real survey results, or counts the moderator assigns on the same ${RULES.surveySize}-point scale. Assigned counts are labelled "Practice counts".`,
  },
  { slot: 3, title: "Main game", body: `${MULT.length} rounds worth ${MULT.map((m) => `${m}×`).join(", ")}.` },
  { slot: 4, title: "Goal", body: `The first team at ${DEFAULT_RULES.target} or more after a round is awarded wins the main game.` },
  { slot: 5, title: "Sudden Death", body: `If nobody has ${DEFAULT_RULES.target} after round ${MULT.length}, tie-breaker questions continue until a team names the No. 1 answer. That team wins.` },
  {
    slot: 6,
    title: "Fast Money",
    body: `Two players from the winning team answer the same ${RULES.fastMoneyQuestions} questions in ${P1_SECONDS} and ${P2_SECONDS} seconds. ${DEFAULT_RULES.fastMoneyTarget} combined points wins the prize.`,
  },
];

export function RulesGlance() {
  return (
    <section id="glance" className="scroll-mt-6" aria-labelledby="glance-title">
      <p className="font-display font-bold text-brand">The game at a glance</p>
      <h2 id="glance-title" className="font-display text-4xl font-bold text-balance">
        Six things to know before the first buzz.
      </h2>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {STAGES.map((stage) => {
          const team = TEAM_STYLE[stage.slot];
          return (
            <li key={stage.title} className="flex flex-col gap-3 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-5">
              <span className="flex items-center gap-3">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-control)] ${team.fill}`} style={{ boxShadow: `0 3px 0 ${team.edge}` }} aria-hidden="true">
                  <TeamShape shape={team.shape} className="h-5 w-5" />
                </span>
                <h3 className="font-display text-xl font-bold">{stage.title}</h3>
              </span>
              <p className="text-pretty text-muted">{stage.body}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
