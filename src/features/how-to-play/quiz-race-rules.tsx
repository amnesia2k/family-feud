import { MAX_POINTS, MIN_CORRECT_POINTS, STREAK_BONUS_MAX, STREAK_STEP } from "@/games/quiz/scoring.ts";
import { DEFAULT_SECONDS, MAX_TEAMS, READ_SECONDS } from "@/games/quiz-race/types.ts";
import { Bullets, Note, RuleSection, Steps } from "./rule-blocks.tsx";

/** Quiz Race's rules: joining, how a question plays, points, and how it ends. Numbers come from the engine. */
export function QuizRaceRules() {
  return (
    <div className="flex flex-col gap-6">
      <RuleSection id="quiz-race-host" number={1} title="The host sets it up" slot={4}>
        <Steps>
          <li>Pick a question pack (or build one: multiple choice or true or false, with pictures if you like), and an answer time.</li>
          <li>Choose Classic (every phone for itself) or Teams (2 to {MAX_TEAMS} teams; a team scores its players&apos; average, so team size doesn&apos;t matter).</li>
          <li>Extras: shuffle the questions, give everyone a friendly party name, or turn on 2-Step Join so only people in the room can get in.</li>
          <li>Put the board on the TV. It shows the QR code and the room code.</li>
        </Steps>
      </RuleSection>
      <RuleSection id="quiz-race-join" number={2} title="Everyone joins" slot={2}>
        <Steps>
          <li>Scan the QR code, or go to /join and type the room code.</li>
          <li>Type a name (or roll the dice for a random one) and pick an avatar. With 2-Step Join on, also tap the shapes shown on the TV, in order.</li>
          <li>Your name pops up on the TV. The host starts when the room is in. Latecomers can still join between questions, starting from zero.</li>
        </Steps>
      </RuleSection>
      <RuleSection id="quiz-race-question" number={3} title="Race the question" slot={1}>
        <Steps>
          <li>The question (and its picture, if it has one) goes up on the TV. For {READ_SECONDS} seconds everyone reads it.</li>
          <li>Then the answers open. Each has a colour and a shape. Your phone shows just the colours and shapes: tap the one that matches the answer on the TV.</li>
          <li>Be quick. Your first tap counts; you can&apos;t change it. Some questions have more than one right answer: any of them counts.</li>
          <li>When everyone has answered, or the clock runs out ({DEFAULT_SECONDS} seconds unless the host or pack says otherwise), the TV charts how the room answered and lights up the right one.</li>
          <li>Then the scoreboard: the top five players (or every team). The host moves on when the room is ready.</li>
        </Steps>
      </RuleSection>
      <RuleSection id="quiz-race-points" number={4} title="Points" slot={3}>
        <Bullets>
          <li>
            A right answer is worth {MAX_POINTS} points the moment the answers open, falling to {MIN_CORRECT_POINTS} at the buzzer. Being right always beats being fast and wrong: a wrong answer scores nothing.
          </li>
          <li>
            Right answers in a row earn a streak bonus: +{STREAK_STEP} for the second, +{2 * STREAK_STEP} for the third, up to +{STREAK_BONUS_MAX}. A miss ends the streak.
          </li>
          <li>Double points questions are worth twice as much. No points questions are just for fun: they don&apos;t change scores or streaks.</li>
          <li>After the last question the TV shows the podium: the top three players, or teams.</li>
        </Bullets>
        <Note>Hosts: your phone shows the right answer and how the room is answering, and you can skip the clock. At the end you get a report of every player&apos;s score and accuracy, and how the room did on each question, to download as a spreadsheet.</Note>
      </RuleSection>
    </div>
  );
}
