# Rules decisions

Every ruling the engine encodes is a flag in `src/shared/rules.ts`, and each one has an acceptance test in `src/shared/engine.test.ts`.

Rulings marked **PENDING FOOTAGE** follow the public format description. They have not yet been checked against broadcast episodes. Plan item 1 ("Verify TV edge cases") is still open. To close it, watch the reference episodes, fill in the timestamp column, and flip the flag if the footage disagrees. Then update the matching test expectation.

| Topic | Chosen behavior | Flag | Status | Footage timestamp |
| --- | --- | --- | --- | --- |
| Board multipliers | Rounds 1–4 use 1×, 1×, 2×, 3× | `multipliers` | From plan | — |
| Target | 300, checked only after a round pot is awarded. Score corrections never end the game on their own. | `target` | From plan | — |
| Face-off: No. 1 | First buzzer naming No. 1 wins control immediately. | — | From plan | |
| Face-off: comparison | Otherwise the other team answers. The higher-ranked answer wins. Any board answer beats a miss. | — | From plan | |
| Face-off: double miss | Goes down the line (TV format). The next player on each team answers in turn, starting with the team that buzzed, with no new buzzer window. Misses keep alternating. Setting the flag to false restores the old reset (new buzzer window). | `faceoffAlternateOnDoubleMiss` | From TV format | |
| Face-off: down-the-line answer | The first answer found on the board down the line wins control outright, whatever its rank. The other side does not get a chance to beat it. Setting the flag to false gives them one chance to beat it. | `faceoffDownLineFirstAnswerWins` | PENDING FOOTAGE | |
| Face-off: ties | Two different board answers cannot tie because ranks are distinct. An already-revealed answer is judged as a miss. | — | Engine invariant | — |
| Face-off reveals | Stay on the board and count toward the round pot, including after a pass. | — | From plan | |
| Play / pass | Face-off winner chooses. Moderator records it. | — | From plan | |
| Steal answer value | A successful steal answer is revealed and added to the pot before the pot goes to the stealing team. | `stealAnswerAddsToPot` | PENDING FOOTAGE | |
| Failed steal | Pot goes to the playing team. Remaining answers can then be shown for zero points. | — | From plan | |
| Sudden Death qualifying | Only the No. 1 answer. After a miss the other side answers. If both miss, the next reserve question is used. | `suddenDeathTopOnly` | From plan | |
| Sudden Death score | Winner adds the No. 1 count × 3 to their score. | `suddenDeathMultiplier`, `suddenDeathAwardsPoints` | PENDING FOOTAGE | |
| Sudden Death reserves exhausted | Moderator declares the winner (no points). | — | App safeguard | — |
| Fast Money timers | 20 s for player 1, 25 s for player 2. The moderator starts the clock after reading question 1. | `fastMoneySeconds` | From plan, timer cue PENDING FOOTAGE | |
| Fast Money duplicates | Player 2 repeating player 1's answer triggers a duplicate cue. Nothing is recorded and the clock keeps running. A duplicate judged later scores 0. | — | From plan | |
| Fast Money target | 200 or more combined wins (exactly 200 wins). No multipliers. | `fastMoneyTarget` | From plan | — |
| Player 1 reaches 200 alone | Team wins immediately and player 2 does not play. | `fastMoneyFirstPlayerCanWinAlone` | PENDING FOOTAGE | |
| Win reached mid-reveal | Win shows the moment the total crosses 200. The moderator can keep revealing the rest. | `fastMoneyContinueRevealAfterWin` | PENDING FOOTAGE | |
| Player 1 reveal | Revealed while player 2 is away, then hidden from the board before player 2 returns. Player 1's total stays visible. | — | From plan | |
