import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { pageMeta } from "@/lib/site";
import { RULES } from "@/shared/rules.ts";

// Every number on this page comes from RULES, so the guide cannot drift from
// what the engine enforces. House rulings that differ from the TV format are
// listed at the bottom and mirror docs/rules-decisions.md.

export const metadata: Metadata = pageMeta({
  title: "How to Play Family Feud: Rules & Fast Money",
  description:
    "Learn how to play Family Feud: the face-off, playing or passing the board, strikes and steals, round multipliers, Sudden Death, and the Fast Money bonus round.",
  path: "/how-to-play",
});

const [P1_SECONDS, P2_SECONDS] = RULES.fastMoneySeconds;
const MULT = RULES.multipliers;
const SAMPLE_POT = 60;
const SAMPLE_SD = 40;
const multLabel = MULT.map((m) => `${m}×`).join(", ");

export default function HowToPlay() {
  return (
    <main className="landing rules-page">
      <div className="surface-dark home-hero">
        <nav className="home-nav" aria-label="Main navigation">
          <Link href="/" className="home-brand">Family Feud.</Link>
          <div className="flex items-center gap-3"><Link href="/join" className="btn-secondary">Join a game</Link><Link href="/host" className="btn-gold">Host a game</Link></div>
        </nav>
        <header className="hero-content rules-hero">
          <span className="hero-badge">The guide to game night</span>
          <h1>Learn the rules.<br /><span>Own the board.</span></h1>
          <p className="hero-description">Two teams. {RULES.surveySize} survey answers. A room full of big guesses. Here is how to take your team from the first buzzer to Fast Money.</p>
          <a href="#game-guide" className="btn-gold hero-cta">Let&apos;s play</a>
        </header>
      </div>

      <div id="game-guide" className="rules-content">
        <Section title="The game at a glance">
          <Table
            head={["Stage", "How it works"]}
            rows={[
              ["Teams", "Two teams. Each team uses one phone as its buzzer. The TV show uses five players a side, but the app works with any number."],
              ["Survey", `Every question was asked of ${RULES.surveySize} people. Each answer is worth one point per person who gave it.`],
              ["Main game", `${MULT.length} rounds worth ${multLabel}.`],
              ["Goal", `The first team at ${RULES.target} or more after a round is awarded wins the main game.`],
              ["Sudden Death", `If nobody has ${RULES.target} after round ${MULT.length}, the first team to name the No. 1 answer wins.`],
              [
                "Fast Money",
                `Two players from the winning team answer the same ${RULES.fastMoneyQuestions} questions in ${P1_SECONDS} and ${P2_SECONDS} seconds. ${RULES.fastMoneyTarget} combined points wins the prize.`,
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
            A pack has exactly {MULT.length} main boards with up to {RULES.maxBoardAnswers} answers each, at least two Sudden Death questions,
            and exactly {RULES.fastMoneyQuestions} Fast Money questions. Answer counts on a question can&apos;t add up to more than{" "}
            {RULES.surveySize}. A board can total less than {RULES.surveySize} because it only shows the top answers.
          </Note>
        </Section>

        <Section title="2. Win control in the face-off">
          <Steps>
            <li>
              One player from each team comes up. Start with the team captains and move down the line each round. Tell the room how many
              answers are on the board.
            </li>
            <li>The moderator reads the question and opens the buzzers. The first phone to buzz answers first.</li>
            <li>If that answer is the No. 1 answer, that team wins control right away.</li>
            <li>
              Otherwise the other player gets to answer. The higher-ranked answer wins control. Any answer on the board beats a miss.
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
            <li>The moderator decides whether the answer matches a survey answer. A match flips that answer and adds its points to the pot.</li>
            <li>A wrong answer, or no answer at all, earns a strike.</li>
            <li>
              If the team uncovers every answer, it wins the pot. On the <strong>third strike</strong>, its turn ends and the other team gets{" "}
              <strong>one</strong> chance to steal.
            </li>
            <li>
              The stealing team can talk it over, then its captain gives one answer. If that answer is still on the board, the stealing team wins
              the pot. If not, the pot goes to the team that played the board.
            </li>
            <li>After the round, the moderator can show the rest of the answers for the room. They are worth no points.</li>
          </ul>
        </Section>

        <Section title="4. Score the round">
          <p>The pot is the total of the uncovered answers, multiplied by the round value. It goes to one team, once.</p>
          <Table
            head={["Round", "Value", `A ${SAMPLE_POT}-point board pays`]}
            rows={MULT.map((m, i) => [`Round ${i + 1}`, `${m}×`, String(SAMPLE_POT * m)])}
          />
          <p>
            After each round, check the scores. The first team at <strong>{RULES.target} or more</strong> wins the main game and goes to Fast
            Money. If both teams are under {RULES.target} after round {MULT.length}, play Sudden Death, even if one team is ahead.
          </p>
        </Section>

        <Section title="5. Sudden Death">
          <Steps>
            <li>
              The next pair of players faces off on a new question. <strong>Only the No. 1 answer counts.</strong>
            </li>
            <li>The first player to buzz answers. After a miss, the other player gets a turn.</li>
            <li>
              The team that names the No. 1 answer wins the main game and adds {RULES.suddenDeathMultiplier}× its points to its score. For
              example, a No. 1 answer worth {SAMPLE_SD} adds {SAMPLE_SD * RULES.suddenDeathMultiplier}.
            </li>
            <li>There is no play or pass, no board play, and no steal.</li>
            <li>If both players miss, the game moves to the next Sudden Death question in the pack.</li>
          </Steps>
        </Section>

        <Section title="6. Fast Money">
          <h3 className="font-display text-xl font-black">Player 1 · {P1_SECONDS} seconds</h3>
          <Steps>
            <li>The winning team picks two players. Player 2 leaves the room so they can&apos;t hear the answers or see the board.</li>
            <li>
              The moderator reads question 1, then starts the {P1_SECONDS}-second clock and asks all {RULES.fastMoneyQuestions} questions in
              order. Players can pass and come back to a question if time is left.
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
            <li>Player 2 gets the same questions in the same order, on a {P2_SECONDS}-second clock.</li>
            <li>
              If player 2 repeats player 1&apos;s answer, the duplicate buzzer sounds and they have to give another answer. The clock keeps
              running.
            </li>
            <li>Player 2&apos;s points are added to player 1&apos;s total. Main-game points and multipliers don&apos;t carry over.</li>
            <li>
              <strong>{RULES.fastMoneyTarget} or more wins</strong>, and exactly {RULES.fastMoneyTarget} counts. The win shows the moment the total
              reaches {RULES.fastMoneyTarget}, and the moderator can keep revealing the rest.
            </li>
          </Steps>
          <Note>
            If player 1 reaches {RULES.fastMoneyTarget} alone, the team wins right away and player 2 doesn&apos;t play.
          </Note>
        </Section>

        <Section title="Moderator checklist">
          <Steps>
            <li>Open the board on the projector and wait for both team phones to connect.</li>
            <li>Read the question, open the buzzers, judge the face-off, and ask “Play or pass?”</li>
            <li>Take one answer per player. Reveal matches and give strikes. After three strikes, take one answer from the other team&apos;s captain.</li>
            <li>Award the pot, check for {RULES.target}, and move on to the next round, Sudden Death, or Fast Money.</li>
            <li>Send player 2 out. Run player 1&apos;s turn and reveal, then hide the answers and bring player 2 back.</li>
            <li>Announce the main-game winner and the Fast Money result.</li>
          </Steps>
          <Note>
            Moderator tools let you give the buzz by hand if a phone acts up, correct a score, release a team&apos;s phone, or end the game early with the current scores as final. Score corrections
            never end the game on their own. Only an awarded round can.
          </Note>
        </Section>

        <Section title="House rules: where the app differs from TV">
          <p>
            A few rulings aren&apos;t settled by the public format description, so the app picks one. These may change once they&apos;re
            checked against broadcast footage.
          </p>
          <Table
            head={["Situation", "On TV", "In this app"]}
            rows={[
              [
                "Steal answer points",
                "The steal answer doesn't add to the pot.",
                "The steal answer is revealed and its points are added to the pot before it goes to the stealing team.",
              ],
              [
                "Equal counts in a face-off",
                "The first answer given wins.",
                "The answer ranked higher on the board wins. Equal counts keep the order set in the pack.",
              ],
              [
                "Both miss in Sudden Death",
                "Not clearly documented.",
                "Move to the next Sudden Death question. If the pack runs out, the moderator declares the winner with no points.",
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
          <Link href="/host" className="btn-gold text-lg">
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
      <h2 className="font-display text-3xl leading-tight font-bold text-royal">{title}</h2>
      {children}
    </section>
  );
}

function Steps({ children }: { children: ReactNode }) {
  return <ol className="flex list-decimal flex-col gap-2 pl-5 marker:font-bold marker:text-royal">{children}</ol>;
}

function Note({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border-l-4 border-gold bg-sky-tint p-3 text-sm">{children}</p>;
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
      <table className="w-full text-left text-sm">
        <thead className="bg-sky-tint text-royal">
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
