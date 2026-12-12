# Rules decisions

Every ruling the engine encodes is a flag in `src/games/survey-says/rules.ts`, and each one has an acceptance test in `src/games/survey-says/engine.test.ts`.

Rulings marked **PENDING FOOTAGE** follow the public format description. They have not yet been checked against broadcast episodes. Plan item 1 ("Verify TV edge cases") is still open. To close it, watch the reference episodes, fill in the timestamp column, and flip the flag if the footage disagrees. Then update the matching test expectation.

Rows marked *per game* are defaults in `DEFAULT_RULES` (TV Classic). The moderator can change them for each game when creating it or in the lobby (`setRules`); each game stores its own copy in `GameState.rules`. Presets live in `RULE_PRESETS`.

| Topic | Chosen behavior | Flag | Status | Footage timestamp |
| --- | --- | --- | --- | --- |
| Board multipliers (*per game*) | Default 4 rounds: 1×, 1×, 2×, 3×. Party preset: 5 rounds, 1×, 1×, 2×, 2×, 3×. Up to 10 rounds; a pack needs one main question per round. | `multipliers` | From plan | — |
| Target (*per game*) | 300, checked only after a round pot is awarded. Score corrections never end the game on their own. | `target` | From plan | — |
| Playing on past the target (*per game*) | Off by default (TV). When on: a team leading at the target before the last round does not end the game by itself; the moderator ends the main game or plays the next round. After the last round the leader at the target wins; a tie at the top or nobody at the target goes to Sudden Death. | `canPlayOnAfterTarget` | House rule | — |
| Face-off: No. 1 | First buzzer naming No. 1 wins control immediately. | — | From plan | |
| Face-off: comparison | Otherwise the other team answers. The higher-ranked answer wins. Any board answer beats a miss. | — | From plan | |
| Face-off: double miss (*per game*) | Goes down the line (TV format). The next player on each team answers in turn, starting with the team that buzzed, with no new buzzer window. Misses keep alternating. Setting the flag to false restores the old reset (new buzzer window). | `faceoffAlternateOnDoubleMiss` | From TV format | |
| Face-off: down-the-line answer | The first answer found on the board down the line wins control outright, whatever its rank. The other side does not get a chance to beat it. Setting the flag to false gives them one chance to beat it. | `faceoffDownLineFirstAnswerWins` | PENDING FOOTAGE | |
| Face-off: ties | Equal survey counts: the answer given first wins control. An answer tied with the top count counts as No. 1. An already-revealed answer is judged as a miss. The moderator can override the result before play or pass (`faceoffOverride`). Set the flag to false to break ties by pack order. | `faceoffTieGoesToFirstAnswer` | Matches TV | — |
| Board-play answer time | About 5 seconds to start answering, counted out loud by the moderator; hesitation is a strike. Guidance only, not timed by the app. | `boardAnswerSeconds` | House rule | — |
| Disputed rulings | Any face-off judgement, play/pass, reveal, or strike in the current round can be undone, newest first, until the pot is awarded. After that, use score correction. | — | App safeguard | — |
| Face-off reveals | Stay on the board and count toward the round pot, including after a pass. | — | From plan | |
| Play / pass | Face-off winner chooses. Moderator records it. | — | From plan | |
| Steal answer value (*per game*) | Modern (Steve Harvey era) scoring: the successful steal answer is revealed to confirm the steal, but its points are not added. The stealing team takes the banked pot. Earlier eras counted it (set the flag to true). | `stealAnswerAddsToPot` | Matches modern TV | |
| Failed steal | Pot goes to the playing team. Remaining answers can then be shown for zero points. | — | From plan | |
| Sudden Death qualifying | Only the No. 1 answer. After a miss the other side answers. If both miss, the next pair faces off on the same question. The moderator may switch to another question (`sdNextQuestion`). | `suddenDeathTopOnly` | Fidelity choice | |
| Sudden Death score and victory (*per game*) | Victory: naming the No. 1 answer wins the main game outright, with no second 300 check. Scoring (separate): the winner adds the No. 1 count × 3. | `suddenDeathMultiplier`, `suddenDeathAwardsPoints` | PENDING FOOTAGE (score) | |
| Sudden Death reserves exhausted | Sudden Death continues until someone names the No. 1 answer. When the moderator switches questions and none are left, they write another one live (`sdAddQuestion`). The moderator can never declare a winner. | — | Matches TV | — |
| Pack without Sudden Death | Sudden Death questions are optional in a pack, but Sudden Death is never skipped. With none prepared, the moderator writes one live. Nobody ever wins on points. | `SECTION_REQUIREMENTS` | App choice | — |
| Pack without Fast Money | Fast Money is optional. Without it, the game ends as soon as a team wins. | `SECTION_REQUIREMENTS` | App choice | — |
| Fast Money timers (*per game*) | 20 s for player 1, 25 s for player 2. The clock starts as the moderator begins reading question 1 and runs straight through all five questions. Passed questions come back after question 5 while time remains. | `fastMoneySeconds` | From TV format | |
| Fast Money duplicates | Player 2 repeating player 1's answer triggers a duplicate cue. Nothing is recorded and the clock keeps running. A duplicate judged later scores 0. | — | From plan | |
| Fast Money target (*per game*) | 200 or more combined wins (exactly 200 wins). No multipliers. | `fastMoneyTarget` | From plan | — |
| Player 1 reaches 200 alone | Player 2 still plays; the win shows during player 2's reveal. Set the flag to true for the shortcut where player 1 wins alone. | `fastMoneyFirstPlayerCanWinAlone` | Matches TV experience | |
| Win reached mid-reveal | Win shows the moment the total crosses 200. The moderator can keep revealing the rest. | `fastMoneyContinueRevealAfterWin` | PENDING FOOTAGE | |
| Player 1 reveal | Revealed while player 2 is away, then hidden from the board before player 2 returns. Player 1's total stays visible. | — | From plan | |
