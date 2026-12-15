import { MAX_POINTS, MIN_CORRECT_POINTS, STREAK_BONUS_MAX, STREAK_STEP } from "@/games/quiz/scoring.ts";
import { DEFAULT_SECONDS, READ_SECONDS } from "@/games/quiz-race/types.ts";
import { Bullets, Note, RuleSection, Steps } from "./rule-blocks.tsx";

/** Quiz Race's rules: how a question plays, how points add up, and how it ends. Numbers come from the engine. */
export function QuizRaceRules() {
  return (
    <div className="flex flex-col gap-6">
      <RuleSection id="quiz-race-join" number={1} title="Everyone joins" slot={2}>
        <Steps>
          <li>The host picks a question pack and puts the board on the TV.</li>
          <li>Each guest scans the QR code (or types the room code at /join), picks a name and an avatar. Every phone plays for itself.</li>
          <li>The host starts when the room is in. Latecomers can still join between questions, starting from zero.</li>
        </Steps>
      </RuleSection>
      <RuleSection id="quiz-race-question" number={2} title="Race the question" slot={1}>
        <Steps>
          <li>The question goes up on the TV. For {READ_SECONDS} seconds everyone reads it.</li>
          <li>Then the four answers open. Each has a colour and a shape, the same on the TV and on your phone.</li>
          <li>Tap the right one, fast. Your first tap counts; you can&apos;t change it.</li>
          <li>When everyone has answered, or the clock runs out ({DEFAULT_SECONDS} seconds unless the pack says otherwise), the answer is revealed.</li>
        </Steps>
      </RuleSection>
      <RuleSection id="quiz-race-points" number={3} title="Points" slot={3}>
        <Bullets>
          <li>
            A right answer is worth {MAX_POINTS} points the moment the answers open, falling to {MIN_CORRECT_POINTS} at the buzzer. Being right always beats being fast and wrong: a wrong answer scores nothing.
          </li>
          <li>
            Right answers in a row earn a streak bonus: +{STREAK_STEP} for the second, +{2 * STREAK_STEP} for the third, up to +{STREAK_BONUS_MAX}. A miss ends the streak.
          </li>
          <li>After each reveal the TV shows the top five. The last question ends on the podium.</li>
        </Bullets>
        <Note>Hosts: you see the right answer and how the room is answering on your phone. The TV and the guests don&apos;t, until you reveal.</Note>
      </RuleSection>
    </div>
  );
}
