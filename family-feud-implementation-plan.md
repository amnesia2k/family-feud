# Family Feud implementation plan

## Goal

Build one host-led browser game based on the Steve Harvey U.S. television format. Two teams scan the same QR code and use one phone each as a buzzer. The moderator uses a separate phone to read and judge answers. A laptop connected to a projector or TV shows the public board. Ship a single game with no game catalog or subscription flow.

## Reference and account access

- [Family Feud Maker](https://family-feud.com/) is the reference for the room, QR join, phone buzzers, and separate board.
- [Reference Fast Money guide](https://family-feud.com/family-feud-fast-money-rules) explains the advertised timing and duplicate behavior. Use official footage to resolve its conflicting reveal guidance.
- [Official Family Feud videos](https://www.familyfeud.com/videos/) and a [full Steve Harvey episode](https://play.xumo.com/networks/family-feud/99991232/XM037XMDWYAA36) are references for gameplay and presentation.
- Account access — The prior inspection reached the Create Account screen. No account was created, so there is no email or password to hand off. If the owner provides reference access separately, inspect a hosted match and record useful UX observations. The public guides and footage are sufficient to start implementation.

## Device flow

1. On their phone, the moderator creates a room, picks a question pack, names two teams, and gets a display link and room code.
2. The moderator opens the display link on the laptop. The projected lobby shows the QR code, a short join code, and both teams’ readiness. The QR directs players to join, while the display link opens a separate read-only view.
3. Each team scans the same code and claims an available team slot. One phone stands in for the active player. The moderator rotates the team’s face-off representative each round, with players rotating physically.
4. Once both teams are connected, the moderator starts. Players buzz in on phones and answer aloud. The moderator judges which survey entry, if any, matches the spoken answer.
5. The display follows the game automatically. Team phones show their own team name and buzzer status. During regular play and Fast Money the moderator manages spoken turns.

## Rules to implement

### Main game

- Use four prepared boards with multipliers **1×, 1×, 2×, 3×**. Each ranked entry carries its survey count as its base value.
- Open a new buzzer window for each face-off. First valid buzz gets the first answer. The No. 1 answer wins immediately. Otherwise the other team gets a chance to beat the first answer. If neither team finds a board answer, rotate representatives and reopen the face-off. Before shipping, confirm reset and tie handling against footage and record the chosen behavior in the rules module.
- Keep valid face-off answers revealed and included in the round pot. The face-off winner chooses play or pass. The moderator can mark that decision from their phone.
- In regular play, a fresh match reveals an answer and adds its value. A miss adds a strike. An already-revealed entry cannot score again. The third strike locks regular play and opens exactly one steal attempt to the opposing team.
- Award the round pot once. Clearing the board or surviving a failed steal gives it to the playing team. A successful steal gives it to the opposing team. Keep the steal-answer value as an explicit scoring decision and verify how the reference TV episodes handle it before locking the test expectation.
- Evaluate the 300-point target only after awarding the round. If neither team qualifies after round four, enter Sudden Death. Only the top answer qualifies. Let the other side answer after a miss and use a reserve question if both miss. Confirm the televised Sudden Death score treatment against footage and encode it explicitly.
- When the winner is determined, close main-game controls and move to Fast Money.

### Fast Money

- Select two players from the winning team. The moderator confirms the second player is out of hearing range before starting the first turn. Keep the second player away from the public display during the first turn and reveal.
- Ask the same five questions in order. Give player one **20 seconds** and player two **25 seconds**, with a moderator cue to start the clock after the first question is read. Allow passes and revisit skipped questions if time remains.
- Capture answers during live play and allow the moderator to map spoken answers to survey entries for scoring. For player two, a repeated answer to the same question triggers a duplicate cue and another guess while the clock runs. Support moderator judgment for synonymous answers, including duplicate responses worth zero.
- Reveal the first player's points while player two is isolated, then hide that reveal before bringing player two back. After the second turn, reveal the scores and combined total. Award the bonus at **200 or more**. Confirm from footage how to handle a first player reaching 200 alone and how the reveal ends when the combined score reaches 200.
- Do not apply main-game multipliers to bonus scores. Expired or unanswered prompts contribute zero. Keep the prize as optional display text.

## Technical approach

Use TypeScript end to end. For a new project, use React for the three views and a single Node service with Socket.IO for room events. If the implementation repo already has equivalent infrastructure, reuse it. Deploy one service that supports persistent WebSocket connections. Use SQLite on a persistent volume for rooms, moderator recovery, state snapshots, and question packs. One service instance is enough for the initial event deployment.

### Pages and permissions

| Page | Access | Data and actions |
| --- | --- | --- |
| /host and /host/:room | Moderator session | Create, start, judge, choose play/pass, operate timers, recover room |
| /join and /join/:code | Join code then assigned team session | Claim an available slot, reconnect, buzz when eligible |
| /display/:room | Read-only display link | Lobby QR, public board, scores, strikes, public timers, results |

Use an opaque moderator credential in a secure session cookie. Give each claimed team a reconnect credential bound to that room and slot. Keep public room access and moderator authority separate. Derive separate server snapshots for moderator, team, and display clients. Never send future questions, unrevealed answers, survey counts for hidden entries, or private Fast Money submissions to a public client. Explicitly scope every mutation to the authenticated role and room.

### Game state and synchronization

- Model room ID, teams and sessions, pack snapshot, current round, stage, revision, scores, revealed entries, strikes, control team, buzzer window, and Fast Money turns and deadlines.
- Model stages explicitly: lobby, face-off, play/pass, regular play, steal, round result, Sudden Death, Fast Money turns and reveals, final result.
- Serialize commands per room. A command carries an action ID and the relevant round or buzzer window ID. Acknowledge accepted and rejected commands. Deduplicate retries and reject stale actions. Persist the updated state before broadcasting role-specific snapshots with an increasing revision.
- Lock the first valid buzz by server arrival order. Later buzzes receive a locked response. Reopening the buzzer issues a new window ID.
- Store timer deadlines on the server. Clients render countdowns from synchronized server time and refresh on reconnect. Reject timed answers after the deadline. Restore or resolve expired turns after a server restart. Keep scoring actions separate from timed answer capture.
- Send the full permitted snapshot on reconnect. A refresh must preserve team slots, scores, active phase, and deadlines. Provide a moderator action to release a team slot if a phone is lost, invalidating the previous team session.
- Use large tap targets and clear locked/open states on phones. Make the display readable from across a room and support fullscreen. Keep player and moderator controls usable in portrait orientation.

### Question packs

A pack contains four main questions, at least two reserve Sudden Death questions, and five Fast Money questions. Each question has an ID, prompt, ranked answer entries, non-negative integer survey points, and optional aliases. Validate duplicate IDs and labels, missing top answers, invalid scores, and conflicts between aliases. Use an original ready-to-play pack and support host-provided JSON packs. Snapshot the selected pack at game start so edits cannot change a running game.

### Moderator question editor

- Add a private, mobile-friendly editor at /host/packs. Let the moderator create, edit, and save drafts, write each question, add or remove answers and aliases, and enter each answer's survey count. Show separate sections for the main rounds, Sudden Death, and Fast Money. Keep JSON import available.
- Display rank automatically from highest to lowest count, with a moderator-controlled display order for equal counts. Make ties visible and require a designated No. 1 answer for Sudden Death. Preview the ranked board before starting a game and validate that every required question is present.
- Include a short scoring guide alongside point entry. Survey 100 people per question and count one response per person. Group equivalent responses before tallying. Each respondent who gave an answer contributes one base point to that answer. For example, if 38 people said “Rice” and 24 said “Bread,” rank Rice above Bread and enter 38 and 24. If these are the only answers shown, the displayed values can total 62 because the board can omit less common responses. Reject totals over 100 and flag counts that are inconsistent with the selected rank.
- Explain the TV scoring at the point of entry. Enter the raw counts for every question. The app applies 1×, 1×, 2×, and 3× to the main-game rounds and checks the 300-point threshold after each award. Fast Money uses raw counts and a combined 200-point target. For example, Rice contributes 38 base points and would contribute 114 to a triple-point round's score if included in the awarded pot.
- Keep draft packs private and freeze the selected version at game start. Label any built-in sample counts that were authored for practice so moderators can distinguish them from survey results.

## Implementation TODO

- [ ] **Moderator authoring.** Build the question editor, inline TV scoring guide, ranking and tie controls, board preview, validation, and draft saving. Verify that a moderator can author an entire playable pack from a phone.

- [ ] **1. Verify TV edge cases.** Review footage and record timestamps for play/pass, steal scoring, Sudden Death scoring, timer cues, and Fast Money reveal and early-win behavior. Turn each confirmed ruling into an acceptance case.
- [ ] **2. Set up the project.** Add TypeScript client and server, shared command types, runtime validation, SQLite migrations, and local start/build scripts.
- [ ] **3. Build the rules engine.** Implement stage transitions and pure scoring functions. Cover face-off outcomes, play/pass, strikes, successful and failed steals, all multipliers, threshold, Sudden Death, and both Fast Money turns.
- [ ] **4. Build packs and storage.** Add the starter pack, JSON import and validation, room snapshots, role sessions, timer deadlines, and action deduplication.
- [ ] **5. Build room creation and join.** Generate display links, short room codes, and QR codes. Claim two distinct team slots, show readiness, and recover existing sessions on refresh.
- [ ] **6. Wire up realtime play.** Authorize socket subscriptions and commands. Serialize game actions, publish role-specific state, handle simultaneous buzzes, and resync on reconnect.
- [ ] **7. Build the moderator view.** Show the question and private answer key. Add phase-aware buttons for reopening buzzers, matching answers, play/pass, strikes, steals, advancing rounds, and running Fast Money.
- [ ] **8. Build team and display views.** Add the team buzzer, lobby and QR display, answer tiles, scores, strike indicators, round multiplier, Fast Money countdown and reveals, and end screen.
- [ ] **9. Verify and rehearse.** Run automated transition and multi-client browser checks, then run a full game with three phones and a projected laptop over the intended venue network.
- [ ] **10. Deploy and document.** Configure HTTPS, WebSocket forwarding, and persistent storage. Document local setup, deployment, how to host, pack format, and the reconnect procedure.

## Definition of done

| Scenario | Expected result |
| --- | --- |
| Moderator creates a pack on a phone | The moderator can write questions and answers, enter survey counts, preview ranks, save the pack, and start a game that applies the correct multipliers. |
| Two teams join by QR | Team slots are distinct, a third device cannot take an occupied slot, and the display updates immediately. |
| Both teams buzz at once | Exactly one buzz wins. Retrying a command or sending an old buzz does not change the winner. |
| Guest inspects its network traffic | The guest receives only its role’s allowed state. It cannot fetch the answer key or submit a moderator action. |
| A team passes after face-off | The opposing team takes control and existing face-off reveals remain on the board. |
| Three strikes, then a steal | Exactly one steal attempt opens. The pot goes to the correct team once, whether the steal succeeds or fails. |
| Match reaches 300 or exhausts four rounds | The app advances to Fast Money or Sudden Death as appropriate. |
| Fast Money includes a pass, repeat, and timeout | The timers use 20 and 25 seconds, duplicate attempts leave the clock running, and the win boundary is exactly 200 points. |
| A team, moderator, or display refreshes mid-game | The role reconnects to the same room and receives current phase, scores, buzzer status, and timer state. |
| Full in-person rehearsal | The moderator runs the whole game on a phone while two team phones buzz and the projected laptop remains on the public board. |
