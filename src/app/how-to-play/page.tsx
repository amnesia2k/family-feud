import type { Metadata } from "next";
import Link from "next/link";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import type { ReactNode } from "react";
import { pageMeta } from "@/lib/site";
import { DEFAULT_RULES, RULE_PRESETS, RULES } from "@/shared/rules.ts";

// Every number on this page comes from RULES, so the guide cannot drift from
// what the engine enforces. House rulings that differ from the TV format are
// listed at the bottom and mirror docs/rules-decisions.md.

export const metadata: Metadata = pageMeta({
  title: "How to Play Family Feud: Rules & Fast Money",
  description:
    "Learn how to play Family Feud: the face-off, playing or passing the board, strikes and steals, round multipliers, Sudden Death, and the Fast Money bonus round.",
  path: "/how-to-play",
});

const [P1_SECONDS, P2_SECONDS] = DEFAULT_RULES.fastMoneySeconds;
const MULT = DEFAULT_RULES.multipliers;
const SAMPLE_POT = 60;
const SAMPLE_SD = 40;
const multLabel = MULT.map((m) => `${m}×`).join(", ");

export default function HowToPlay() {
  return (
    <main className="landing rules-page">
      <div className="surface-dark home-hero">
        <nav className="home-nav" aria-label="Main navigation">
          <Link href="/" className="home-brand">Family Feud.</Link>
          <div className="flex items-center gap-3"><ModeToggle className="mode-toggle-stage" /><Link href="/join" className="btn-secondary">Join a game</Link><Link href="/host" className="btn-accent">Host a game</Link></div>
        </nav>
        <header className="hero-content rules-hero">
          <span className="hero-badge">The guide to game night</span>
          <h1>Learn the rules.<br /><span>Own the board.</span></h1>
          <p className="hero-description">Two teams. {RULES.surveySize} survey answers. A room full of big guesses. Here is how to take your team from the first buzzer to Fast Money.</p>
          <a href="#game-guide" className="btn-accent hero-cta">Let&apos;s play</a>
        </header>
      </div>

      <div id="game-guide" className="rules-content">
        <Section title="The game at a glance">
          <Table
            head={["Stage", "How it works"]}
            rows={[
              ["Teams", "Two teams. Each team uses one phone as its buzzer. The TV show uses five players a side, but the app works with any number."],
              [
                "Survey",
                `Every question is scored as if ${RULES.surveySize} people were asked: each answer is worth one point per person who gave it. A pack can use real survey results, or counts the moderator assigns on the same ${RULES.surveySize}-point scale. Assigned counts are labelled "Practice counts".`,
              ],
              ["Main game", `${MULT.length} rounds worth ${multLabel}.`],
              ["Goal", `The first team at ${DEFAULT_RULES.target} or more after a round is awarded wins the main game.`],
              ["Sudden Death", `If nobody has ${DEFAULT_RULES.target} after round ${MULT.length}, tie-breaker questions continue until a team names the No. 1 answer. That team wins.`],
              [
                "Fast Money",
                `Two players from the winning team answer the same ${RULES.fastMoneyQuestions} questions in ${P1_SECONDS} and ${P2_SECONDS} seconds. ${DEFAULT_RULES.fastMoneyTarget} combined points wins the prize.`,
              ],
            ]}
          />
        </Section>

        <Section title="1. Set up the room">
          <Steps>
            <li>
              The moderator picks a question pack and can add an optional Fast Money prize. The prize can be anything,
              like pizza night or bragging rights.
            </li>
            <li>Open the board link on a laptop or projector and go fullscreen. The board only shows what the room is allowed to see.</li>
            <li>Each team scans the QR code or enters the room code on one phone. That phone becomes the team buzzer.</li>
            <li>Both teams start at 0. The game starts once both phones show as connected.</li>
          </Steps>
          <Note>
            This page describes the default rules (TV Classic). When creating a game, and in the lobby before it starts, the moderator can
            change them: the number of rounds and their multipliers, the target score, playing on past the target, steals, Sudden Death
            points, and the Fast Money clocks and target. Presets: {RULE_PRESETS.map((p) => p.name).join(" and ")}.
          </Note>
          <Note>
            A pack needs one main board per round ({MULT.length} by default), and every question has {RULES.minAnswers} to {RULES.maxAnswers} answers. Sudden Death and Fast Money questions are
            optional. Without Sudden Death questions, the moderator writes one on the spot if the game needs it. Without Fast Money, the game
            ends when a team wins. Answer counts on a question can&apos;t add up to more than {RULES.surveySize}. A board can total less than{" "}
            {RULES.surveySize} because it only shows the top answers.
          </Note>
        </Section>

        <Section title="2. Win control in the face-off">
          <Steps>
            <li>
              One player from each team comes up. Start with the team captains and move down the line each round. Tell the room how many
              answers are on the board.
            </li>
            <li>The moderator reads the question aloud, then shows it on the TV and opens the buzzers. During the face-off the phones show only the buzzer. The first phone to buzz answers first.</li>
            <li>If that answer is the No. 1 answer, or tied with its count, that team wins control right away.</li>
            <li>
              Otherwise the other player gets to answer. The answer with the higher count wins control. If both answers have the same count, the
              one given first wins. Any answer on the board beats a miss.
            </li>
            <li>
              If both players miss, go down the line. The next player on each team answers in turn, starting with the team that buzzed,
              until someone finds an answer on the board. The first team to find one wins control, even if it isn&apos;t the No. 1 answer.
            </li>
            <li>
              The team that wins control chooses to <strong>play</strong> or <strong>pass</strong>. On a pass, the other team plays the board.
            </li>
          </Steps>
          <Note>
            Answers found during the face-off stay on the board and count toward the round&apos;s pot, even after a pass. An answer that is
            already showing can&apos;t score again and counts as a miss.
          </Note>
        </Section>

        <Section title="3. Play the board, then the steal">
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li>The team in control goes down its line. Each player gives one answer per turn.</li>
            <li>
              <strong>No conferring.</strong> Players answer on their own. Teammates can&apos;t help, hint, or discuss answers during board play.
              The only time a team talks it over is the steal.
            </li>
            <li>
              Each player has about <strong>{RULES.boardAnswerSeconds} seconds</strong> to start answering. The moderator counts it out. Hesitating
              past that counts as no answer.
            </li>
            <li>The moderator decides whether the answer matches a survey answer. A match flips that answer and adds its points to the pot.</li>
            <li>A wrong answer, or no answer in time, earns a strike.</li>
            <li>
              If the team uncovers every answer, it wins the pot. On the <strong>third strike</strong>, its turn ends and the other team gets{" "}
              <strong>one</strong> chance to steal.
            </li>
            <li>
              The stealing team can talk it over, then its captain gives one answer. If that answer is still on the board, it&apos;s revealed and the
              stealing team wins the pot as it stands. The steal answer&apos;s own points are not added. If the answer isn&apos;t on the board, the
              pot goes to the team that played the board.
            </li>
            <li>After the round, the moderator can show the rest of the answers for the room. They are worth no points.</li>
          </ul>
        </Section>

        <Section title="4. Judging answers">
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li>
              <strong>Synonyms count.</strong> Accept an answer that means the same as a board answer: a synonym, a plural, a brand name, or a more
              specific version (&ldquo;Labrador&rdquo; for &ldquo;Dog&rdquo;). The moderator&apos;s screen lists alternatives the pack already
              accepts.
            </li>
            <li>
              <strong>Too vague? Ask once.</strong> If an answer could match more than one board answer, or none clearly (&ldquo;food&rdquo; when the
              board has &ldquo;Pizza&rdquo;), ask the player to be more specific before you rule. Their clarified answer is final.
            </li>
            <li>The moderator&apos;s ruling stands. Players can&apos;t argue an answer onto the board.</li>
            <li>
              <strong>Fixing a wrong call.</strong> Until the round&apos;s pot is awarded, the moderator can tap <strong>Undo</strong> to take back
              the last ruling, one step at a time: a reveal, a strike, a face-off judgement, or play or pass. Right after a face-off, the moderator can
              also give control to the other team. Once the pot is awarded, the result is final. Fix any later mistake with a score correction.
            </li>
          </ul>
        </Section>

        <Section title="5. Score the round">
          <p>The pot is the total of the uncovered answers, multiplied by the round value. It goes to one team, once.</p>
          <Table
            head={["Round", "Value", `A ${SAMPLE_POT}-point board pays`]}
            rows={MULT.map((m, i) => [`Round ${i + 1}`, `${m}×`, String(SAMPLE_POT * m)])}
          />
          <p>
            After each round, check the scores. The first team at <strong>{DEFAULT_RULES.target} or more</strong> wins the main game and goes to
            Fast Money. If both teams are under {DEFAULT_RULES.target} after round {MULT.length}, play Sudden Death, even if one team is ahead.
          </p>
          <p>
            With <strong>play on</strong> turned on (the Party preset does this), reaching {DEFAULT_RULES.target} gives the moderator a choice: end
            the main game, or play the next round so everyone gets a turn. Then the leader at {DEFAULT_RULES.target} or more after the last
            round wins, and a tie at the top goes to Sudden Death.
          </p>
        </Section>

        <Section title="6. Sudden Death">
          <Steps>
            <li>
              The next pair of players faces off on a new question. <strong>Only the No. 1 answer counts.</strong>
            </li>
            <li>The first player to buzz answers. After a miss, the other player gets a turn.</li>
            <li>
              <strong>Victory:</strong> the team that names the No. 1 answer wins the main game right away and goes to Fast Money. There is no
              second {DEFAULT_RULES.target}-point check, so the winner&apos;s total can still be under {DEFAULT_RULES.target}.
            </li>
            <li>
              <strong>Scoring:</strong> separately, the winning team adds {DEFAULT_RULES.suddenDeathMultiplier}× the No. 1 answer&apos;s points to its
              score. For example, a No. 1 answer worth {SAMPLE_SD} adds {SAMPLE_SD * DEFAULT_RULES.suddenDeathMultiplier}.
            </li>
            <li>There is no play or pass, no board play, and no steal.</li>
            <li>
              If both players miss, the next pair from each team faces off on the <strong>same question</strong>. This keeps going until a team
              names the No. 1 answer.
            </li>
            <li>
              If a question proves impossible, the moderator can switch to another one. When the pack runs out, the moderator writes a new
              question on the spot.
            </li>
          </Steps>
        </Section>

        <Section title="7. Fast Money">
          <h3 className="font-display text-xl font-black">Player 1 · {P1_SECONDS} seconds</h3>
          <Steps>
            <li>The winning team picks two players. Player 2 leaves the room so they can&apos;t hear the answers or see the board.</li>
            <li>
              The {P1_SECONDS}-second clock starts the moment the moderator begins reading question 1. The moderator then asks all{" "}
              {RULES.fastMoneyQuestions} questions back to back without stopping.
            </li>
            <li>
              A stuck player can say &ldquo;pass&rdquo;. After question {RULES.fastMoneyQuestions}, the moderator goes back to the passed
              questions, in order, while time remains.
            </li>
            <li>When time runs out or every question is answered, the moderator locks the scores. A blank or a non-survey answer scores 0.</li>
            <li>Reveal each answer and its points, in order, on the board.</li>
            <li>
              Hide player 1&apos;s answers before player 2 comes back. Player 1&apos;s total stays on the board, so player 2 knows how many
              points they need.
            </li>
          </Steps>

          <h3 className="font-display text-xl font-black">Player 2 · {P2_SECONDS} seconds</h3>
          <Steps>
            <li>Player 2 gets the same questions in the same order, on a {P2_SECONDS}-second clock that starts the same way.</li>
            <li>
              If player 2 repeats player 1&apos;s answer, the duplicate buzzer sounds and they have to give another answer. The clock keeps
              running.
            </li>
            <li>Player 2&apos;s points are added to player 1&apos;s total. Main-game points and multipliers don&apos;t carry over.</li>
            <li>Player 2 always plays, even if player 1 already reached {DEFAULT_RULES.fastMoneyTarget} on their own.</li>
            <li>
              <strong>{DEFAULT_RULES.fastMoneyTarget} or more wins</strong>, and exactly {DEFAULT_RULES.fastMoneyTarget} counts. The win shows the moment the total
              reaches {DEFAULT_RULES.fastMoneyTarget}, and the moderator can keep revealing the rest.
            </li>
          </Steps>
        </Section>

        <Section title="Moderator checklist">
          <Steps>
            <li>Open the board on the projector and wait for both team phones to connect.</li>
            <li>Read the question, open the buzzers, judge the face-off, and ask “Play or pass?”</li>
            <li>
              Take one answer per player, with no conferring. Count {RULES.boardAnswerSeconds} seconds for a hesitating player. Reveal matches and give
              strikes. After three strikes, let the other team confer, then take one answer from its captain.
            </li>
            <li>Award the pot, check for {DEFAULT_RULES.target}, and move on to the next round, Sudden Death, or Fast Money (or play on, if the rules allow it).</li>
            <li>Send player 2 out. Run player 1&apos;s turn and reveal, then hide the answers and bring player 2 back.</li>
            <li>Announce the main-game winner and the Fast Money result.</li>
          </Steps>
          <Note>
            Moderator tools let you undo a disputed ruling before the pot is awarded, give the face-off to the other team, give the buzz by hand
            if a phone acts up, correct a score, release a team&apos;s phone, or end the game early with the current scores as final. Score
            corrections never end the game on their own. Only an awarded round can.
          </Note>
        </Section>

        <Section title="House rules: where the app differs from TV">
          <p>
            Where the TV format is unclear, or doesn&apos;t fit a living room, the app makes a call. The rest of this guide follows the modern
            (Steve Harvey era) show.
          </p>
          <Table
            head={["Situation", "On TV", "In this app"]}
            rows={[
              [
                "Survey counts",
                `A real survey of ${RULES.surveySize} people.`,
                `Real survey results, or counts the moderator assigns on the same ${RULES.surveySize}-point scale (labelled "Practice counts").`,
              ],
              [
                "Answer time in board play",
                "The host's judgement. Hesitating too long earns a strike.",
                `About ${RULES.boardAnswerSeconds} seconds, counted out loud by the moderator. The app doesn't time it.`,
              ],

              [
                "Fast Money prize",
                "A cash jackpot, or $5 per point below the target.",
                "Whatever prize the moderator types in when creating the room. There's no consolation payout.",
              ],
              ["Team size", "Five players per team.", "Any size. The moderator calls up face-off players."],
            ]}
          />
        </Section>

        <div className="flex flex-wrap gap-4">
          <Link href="/host" className="btn-accent text-lg">
            Host a game
          </Link>
          <Link href="/join" className="btn-secondary text-lg">
            Join with code
          </Link>
        </div>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rule-section flex flex-col gap-5">
      <h2 className="font-display text-3xl leading-tight font-bold text-brand">{title}</h2>
      {children}
    </section>
  );
}

function Steps({ children }: { children: ReactNode }) {
  return <ol className="flex list-decimal flex-col gap-2 pl-5 marker:font-bold marker:text-brand">{children}</ol>;
}

function Note({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border-l-4 border-accent bg-surface-tint p-3 text-sm">{children}</p>;
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface-tint text-brand">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-4 font-display font-black">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="border-t border-line align-top">
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="px-4 py-4 font-semibold whitespace-nowrap">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="px-4 py-4">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
