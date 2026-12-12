# Creative plan

One page on how PartyDeck looks, moves, sounds and talks. The research and the
phases are in [ui-revamp-plan.md](ui-revamp-plan.md); this page records the
picked look. The studied platforms are context only: nothing here copies them.

## The one idea

**A deck of games dealt onto a game-night table.** Each game is a card the host
deals; the room is the table; the TV is the show everyone watches together.
Every choice below should feel like a physical game piece: chunky, warm,
tactile and a little loud, never corporate.

## Type

| Role | Default | Host can pick instead |
|---|---|---|
| Headings, scores, the TV | **Baloo 2** (rounded, friendly, reads well at 4 m) | Bricolage Grotesque (sharper, editorial), Lilita One (heavy poster face, no bold weights) |
| Everything you read | **Nunito** (soft, open, easy on a phone) | DM Sans (neutral, crisp) |

All free (SIL Open Font License) through `next/font`. Only the defaults are
preloaded; the others load when a host picks them. Scores and timers use
tabular numbers.

## Colour

Two palettes, each with a light and a dark mode. The host picks the palette
(saved on their account, decision U6); each device picks light or dark.

| Palette | Mood | Brand | Accent | Dark stage |
|---|---|---|---|---|
| **Felt & Coral** (default) | A game-night table: felt green, coral, sunny yellow | coral `#e8502a` | sunny `#ffc23d` | felt `#0b2422` |
| **Midnight & Mint** | A late-night party: deep plum, fresh mint, tangerine | mint `#0fa97a` | tangerine `#ff8a3d` | plum `#120e22` |

- Light mode is warm paper (`#fff7ec` for Felt, `#f6f7fb` for Midnight) for
  bright venues and daytime projectors. Dark mode suits dim party rooms.
- Team A wears the brand colour, Team B the accent. Later games get the
  8-colour team palette, each colour paired with a shape (ui-revamp-plan §6).
- Components only use tokens (`brand`, `accent`, `stage`, `paper`, `ink`,
  `on-*`), so every screen works in all four combinations. Check them on
  `/fixtures` with the Theme switcher.

## Shape and depth

Pieces, not panels: thick rounded buttons and cards with a solid edge shadow
underneath. Pressing a piece pushes it down by its edge. Tiles flip like
cards; chips pop in like counters dropped on the table.

## Motion

- **flip**: board tiles turning over on a reveal.
- **pop**: a spring for joins, chips and badges.
- **slide**: the cut between game phases, carrying the team colour through.
- **count**: scores rolling up.

Big moments are earned: reveals, a lead change and the final podium get motion
and sound; everything else stays calm and fast. Only transform and opacity
animate, and every effect has a reduced-motion version.

## Sound

A small cue library: join, buzz, correct, wrong (the strike), reveal, lead
change, timer tick, finale. It plays on the TV only, with one mute control.
Lobby music is off by default (decision U5).

## Voice

Like a good party host: short, warm, a little playful, never smug.

- Say what happened and what to do next: "Couldn't save the pack. Check the
  connection and try again."
- Celebrate the room, not the software: "Nailed it!", "So close", "Survey says…".
- No jargon on guest screens: "room code", never "session token".
- Every message is a toast, using our own card.

## Names

PartyDeck is the platform's working name (U1); Survey Says is the public name
of the Feud game (U2). Both may still change after domain and trademark checks.
