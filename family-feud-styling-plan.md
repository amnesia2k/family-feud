# Family Feud styling plan

Use this Markdown handoff alongside the [implementation plan](https://chatgpt.com/library?file_id=libfile_11a8e56df25c8191883ca9172dc7d425). It covers the standalone game from entry through Fast Money, including the moderator’s question editor.

## Reference direction

[Family Feud Maker](https://family-feud.com/) pairs vivid blue and golden yellow with chunky rounded headlines, near-white cards, rounded buttons, and playful icons. Keep that energy. Use a solid royal-blue hero or lobby with white lettering and a yellow primary action. Across the game, use solid fills, hard color boundaries, raised controls, and quick answer flips to create depth. Skip two-color and multicolor gradients everywhere, including backgrounds, text, buttons, icons, tiles, and overlays. Use selective accent colors in distinct blocks.

The public site shows the visual language and describes flip panels and live scoring. Its hosted game sits behind signup, so the layouts and interaction details below are proposals for this game.

## Palette and type

These hex values are proposed starting tokens inspired by the reference.

| Token | Value | Use |
| --- | --- | --- |
| Stage | `#102653` | Projected background and solid shadow edge |
| Royal blue | `#1554D8` | Hero, hidden answers, Team A, focus and primary controls on light surfaces |
| Gold | `#FFC629` | Team B, points, round multiplier and prominent action on blue |
| Warm canvas | `#FAF7EF` | Moderator and team phone backgrounds |
| Paper | `#FFFFFF` | Public answer faces, host cards, QR backing |
| Ink | `#14213A` | Text on light and gold surfaces |
| Muted ink | `#54627A` | Helper text on light surfaces |
| Strike red | `#B42332` | Strike, wrong answer, timeout |
| Success green | `#166646` | Connected, saved, accepted |
| Line | `#D7DDEA` | Field and card borders |

Use white on royal blue and navy ink on gold. Pair status colors with text and icons. Keep team positions consistent throughout the game and label them with their names. Verify contrast for rendered text, boundaries, and focus rings in every state.

- **Nunito 800–900** for headings, team names, scores, and buzzer text. Use tabular numerals for points and clocks.
- **Instrument Sans 400–700** for rules prompts, form labels, answer text, and host controls.
- Base spacing on 4, 8, 12, 16, 24, and 32 px. Use roughly 12 px corners on controls and 16 px on panels. Reserve circles for buzzer caps and strike indicators.
- Give primary actions and hidden answer tiles a solid darker lower edge, around 4 px. Move a pressed control down 2 px. Keep routine form surfaces flat with visible borders.

## Screen specifications

| Surface | Composition and behavior |
| --- | --- |
| Entry | Solid blue header with the game title. Put **Host a game** and **Join with code** up front. Use a short subtitle if needed to explain which device to use. |
| Projected lobby | Center a black-on-white QR with an unobstructed quiet zone. Put “Scan to join” and the large fallback code beside it. Show the two team slots with persistent names and “Waiting” or “Connected” underneath. |
| Projected main board | On navy, use a wide question heading, two fixed team score panels, a central round pot, and a small multiplier label. Show 3–4 answers in one column and 5–8 in two columns where space permits. Read rank down the left column, then down the right. Scale beyond that count if packs allow it. Keep the board and scores within the visible stage. |
| Answer tiles | Closed tile has a centered rank on blue. The revealed tile has a paper answer face and a fixed-width gold points block. Allow two lines for longer answers and keep score digits aligned across tiles. Separate base answer values from the round pot and awarded team points with explicit labels. |
| Face-off, strikes, and steals | Frame the first team to buzz with a visible outline and a label such as “Team A buzzed first.” Briefly show a large red X on a strike and keep a persistent “2 of 3 strikes” indicator. When a steal opens, name the team and say “One guess to steal.” Keep scores and board geography stable. |
| Sudden Death | Keep team scores in the same positions. Show “Sudden Death” and “Find the No. 1 answer” above a single centered tile. Give this phase a solid gold title strip. |
| Fast Money display | Make the numeric clock the focal point during timed play. After each turn, switch to five aligned reveal rows and a prominent combined score toward 200. Keep Player 1’s answers and points off the display during Player 2’s live turn. Use one short gold accent animation for the final result. |
| Team phone | Use a team-color header, one status line, and a large centered buzzer within comfortable thumb reach. Show explicit states such as “Waiting for face-off,” “Buzz now,” “Buzz sent,” “You buzzed first,” “Other team buzzed first,” and “Reconnecting.” Only show a winning state after server confirmation. Keep the same buzzer footprint when locked. |
| Moderator phone | Use a light control surface with a compact phase and score header, the full question, and a ranked private answer list. Each row shows the answer, base points, and reveal state. Keep relevant actions within thumb reach above the safe area. Separate **Strike** from reveal actions and only surface play/pass, steal, advance, and timer controls in the applicable phase. |
| Question editor | Use separate sections for main rounds, Sudden Death, and Fast Money. Each question opens a single-column editor with prompt, answer text, survey count, rank preview, and optional aliases. Offer a clearly labeled tie-order control. Put the scoring guide beside the points field or immediately beneath it on mobile. Show the running sum, field errors, save status, and a board preview using the same public tiles. |

## Scoring guide inside the editor

Use the label **Survey count**. Under the first points field, show this copy:

> Survey 100 people. Each person who gave an answer adds one point to it. If 38 people said “Rice,” enter 38. Higher counts rank first.

Show the running count as **62 of 100 responses on the board**. Explain that displayed answers may represent fewer than 100 responses and flag totals above 100. In the main-round preview show **38 base points × 3 = 114** for a triple round. Keep the 300-point match target in the main-game help and the 200-point target with Fast Money. Fast Money fields display raw counts.

## Motion, sound, and responsive behavior

- Flip an answer in roughly 220 ms. Make reduced motion an instant reveal. Show scoring and state changes immediately enough to keep pace with the moderator.
- Use a short, distinct sound for a confirmed buzz, answer reveal, strike, and timeout. Keep sound opt-in through one control on the display so multiple devices do not play duplicate sounds. Pair every cue with a visual state.
- Design the display at 1920 × 1080 and verify at 1280 × 720 with safe margins around the edges. Test from the back of the room. Start at 28–44 px for answers at 1080p and 56–88 px for team scores. Use responsive scaling and accommodate long names and prompts without horizontal scrolling.
- Test all phone views at 320, 375, and 430 px wide. Use 48 px minimum touch targets, visible focus, and a safe-area inset for sticky controls. Ensure the on-screen keyboard leaves the active authoring field and save status usable.
- Keep reconnect states in the existing layout. Dim controls that cannot accept an action and show who is waiting. Preserve the last confirmed board while the display reconnects.

## Styling implementation TODO

- [ ] Define shared solid color, typography, spacing, radius, focus, and raised-edge tokens.
- [ ] Build presentation fixtures for lobby readiness, empty and partly revealed boards, long labels, all three strikes, a steal, Sudden Death, both Fast Money turns, and the final result.
- [ ] Style the projected lobby and board first. Test QR scanning, room-code fallback, full screen, and distance readability.
- [ ] Style team join and buzzer states, including simultaneous buzz outcomes and reconnect.
- [ ] Style the moderator’s private live controls and question editor, including the ranking preview, tie ordering, scoring guide, and save/error states.
- [ ] Add reveal motion, reduced-motion variants, and opt-in sound.
- [ ] Run a visual rehearsal on a projected laptop and three phones. Confirm one-hand moderator use, legible long answers, scan reliability, distinct team and strike states, and that the public board never exposes private answers.
- [ ] Check all rendered surfaces for gradients, clipped labels, contrast issues, and controls that shift when state changes.
