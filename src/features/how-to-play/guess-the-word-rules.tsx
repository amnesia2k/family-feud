import { DEFAULT_PASSES, DEFAULT_SECONDS, MAX_TEAMS, MIN_TEAMS } from "@/games/guess-the-word/types.ts";
import { Bullets, Note, RuleSection, Steps } from "./rule-blocks.tsx";

/** Guess the Word's rules: joining, a turn, the two modes and scoring. Numbers come from the engine. */
export function GuessTheWordRules() {
  return (
    <div className="flex flex-col gap-6">
      <RuleSection id="guess-the-word-host" number={1} title="The host sets it up" slot={4}>
        <Steps>
          <li>Pick a word pack (or write your own, one word per line), and a mode: Describe or Charades.</li>
          <li>
            Choose {MIN_TEAMS} to {MAX_TEAMS} teams, the time per turn ({DEFAULT_SECONDS} seconds is standard), how many rounds, and how many words a clue giver may pass ({DEFAULT_PASSES} unless you change it).
          </li>
          <li>Put the board on the TV. It shows the QR code and the room code.</li>
        </Steps>
      </RuleSection>
      <RuleSection id="guess-the-word-join" number={2} title="Everyone joins" slot={2}>
        <Steps>
          <li>Scan the QR code, or go to /join and type the room code. Type a name and pick an avatar.</li>
          <li>Phones are dealt into teams as they join, so the teams stay even. The TV shows who is on which team.</li>
          <li>Latecomers can join at any point; they go to the smallest team.</li>
        </Steps>
      </RuleSection>
      <RuleSection id="guess-the-word-turn" number={3} title="Take a turn" slot={6}>
        <Steps>
          <li>The TV names the team that is up and its clue giver. Everyone on the team gets a go at giving clues, in turn.</li>
          <li>The clue giver taps Start the clock. A word appears on their phone, and only theirs: not on the TV, not on anyone else&apos;s phone.</li>
          <li>Describe mode: talk around the word without saying it or any part of it. Charades mode: act it out, with no talking, mouthing or pointing at things in the room.</li>
          <li>The team shouts guesses. When they get it, the clue giver taps Got it and the next word appears. Stuck? Tap Pass (if the game allows passes).</li>
          <li>When the clock runs out, the TV shows every word from the turn. Then the next team is up.</li>
        </Steps>
      </RuleSection>
      <RuleSection id="guess-the-word-points" number={4} title="Points" slot={3}>
        <Bullets>
          <li>Every word the team gets is a point for the team. Passed words score nothing and don&apos;t come back.</li>
          <li>Every team plays once a round. After the last round, the team with the most points wins.</li>
        </Bullets>
        <Note>Hosts: you never see the word either, so you can play too. If a clue giver&apos;s phone acts up, you can tap Got it or Pass for them. After a turn you can flip a word between got it and missed if the room disagrees, hand a turn to someone else on the team, or skip it.</Note>
      </RuleSection>
    </div>
  );
}
