# M5 + M6 working plan: game library, Event Mode, and two clean-ups

Target: ship tonight (2026-12-19). Four PRs, in this order. Each leaves the
app working and goes to production on merge. Exit tests come from
platform-plan.md: **M5**, a host can discover, configure and start any live
game from one place; **M6**, a host can run a multi-game event and guests
never have to rejoin.

## Where we start

Much of M5 already exists: `/host/games` lists every game, each game's setup
screen picks a pack, configures and starts, and packs can be created,
duplicated, imported and exported for every game. What's missing is a public
catalogue, a pack preview while setting up, and a host home that still
features only Survey Says.

M6 has its foundation: every room belongs to an `events` row (M3 step 6), but
those events are made automatically, one per game, with no screens.

## PR 1: drop `teamSessions` (small, first)

Checked 2026-12-19: the production table is empty; dev holds 2 rows from
12 Dec (rooms long finished).

- Delete the 2 dev rows, then remove the table from `convex/schema.ts`.
- Remove the legacy fallbacks: `participantForToken` and `removeSeatHolders`
  (`convex/model/participants.ts`), `deleteRoomChildren` (`convex/model/rooms.ts`).
- Tests: the existing seat, release and purge tests must still pass.
- Docs: tick the TODO item, update m3-plan.md step 3.

## PR 2: keep Clerk and Convex off the public pages (Lighthouse)

Lighthouse mobile is 50–60, mostly React DOM plus the Clerk and Convex
clients. The public pages (`/`, `/how-to-play`, `/games`) use neither.

- Root layout keeps only html, fonts, theme script, motion and the toaster.
- A route group `src/app/(app)/` with its own layout holds `ClerkProvider`,
  `ConvexClientProvider`, `ModeSync` and `BackGate`; every app route moves
  into it with `git mv` (URLs don't change: route groups aren't in the path).
- Check the home join box (router only) and the mode toggle still work
  without the providers.
- Measure: Lighthouse mobile before and after on `/` and `/how-to-play`;
  record the numbers in TODO.md.

Done first among the feature PRs because it moves route files; M5 and M6 add
their routes on top of it.

## PR 3: M5, the game library

- **Catalogue data:** `catalog.ts` gains, per game, formats (teams / solo),
  typical length, what each phone does and what the host needs.
- **Public catalogue `/games`:** a card per game with that data, its rules
  modal, and "Host it". Coming games show what they'll be. Linked from the
  site nav, the home page's games section ("See every game") and the footer;
  added to the sitemap.
- **Host home:** the Survey Says-only feature card becomes a "Run an event"
  card (links to M6) above a grid of every live game.
- **Pack preview:** on each setup screen, "Preview" next to the chosen pack
  opens a modal with its first questions or words (from `packs.get`, laid out
  per game through `packToolsFor`).
- **Copy:** home and how-to-play mention the catalogue.

## PR 4: M6, Event Mode

### How it works for people

1. The host creates an event (name, which games in which order, scoring on
   or off). The event gets its own 5-letter code.
2. The TV opens the event board once. It shows a welcome screen with the QR
   code, and lists guests as they join.
3. Guests scan once and pick a name and avatar. That's their identity for
   the whole night.
4. The host starts the next game in the lineup (picking its pack on the
   game's normal setup screen). The TV switches to the game; phones switch on
   their own. In player games (Quiz Race, Guess the Word) every guest is
   already in, under the same name. In Survey Says two guests claim the team
   buzzers and everyone else watches the TV.
5. When a game ends, the host returns to the event: the TV shows a break
   screen with the event leaderboard and "Next up". Phones show the guest's
   points and rank.
6. At the end the TV shows the results: podium, leaderboard and summary.

### Data (all additive)

- `events` gains, for Event Mode events only: `code`, `lineup`
  (ordered game IDs), `screen` (`welcome | game | break | results`),
  `currentRoomId`, `scoring` (`placement | off`), `endedAt`; index `by_code`.
  The automatic one-game events keep none of these and behave as today.
- New `eventGuests`: `eventId`, `tokenHash`, `name`, `avatar`, `createdAt`.
- `participants` gains an optional `guestId`.

### Identity across games

A guest holds one secret token for the event. Entering a game's room creates
that room's participant with the **same token hash**, so the game's own
screens work unchanged: the event phone saves the token as the pass for the
current room's code and renders the game's Player screen.

- Player games: the server enters the guest automatically
  (`events.enterRoom`), through the game's own `join` rule, so a game that
  is closed to new players says so.
- Seat games: the game's normal join screen shows; `participants.join`
  reuses the event token when it belongs to the room's event. Survey Says'
  join starts sending the stored token.
- A room's own code, typed on a phone, redirects to its event's code, so a
  guest can't end up outside the event.

### Scoring

Plugins gain an optional `placings(state)`: finishing places by participant
or seat, once the game is over. With scoring on, places become event points
(1st 3, 2nd 2, 3rd 1; a team's points go to each member). Games that don't
score, or scoring off, add nothing. Computed when read from the event's rooms
(an event holds a handful), so no new table.

### Screens and functions

- Convex `events.ts`: `create`, `update` (name, lineup, scoring), `mine`,
  `get` (host), `setScreen`, `join` (guest), `enterRoom`, `display` (TV),
  `guest` (phone view), `leaderboard`, `removeGuest`. `rooms.create` with an
  Event Mode event makes the new room current and switches the screen to
  `game`.
- Host: `/host/events` (list), `/host/events/new`, `/host/events/[id]`
  (console: code and TV link, lineup with reorder, Start next game, Welcome /
  Break / Results / End, guests, leaderboard). A game console in an event
  shows "Back to event".
- TV: `/display/event/[id]`: event screens, or the current game's display
  inside the same shell.
- Phone: `/join/[code]` resolves an event code to the event phone shell.
- Account purge deletes `eventGuests`. Every new screen gets `<ModeToggle />`;
  new components go on `/dev/components`.

### Home and how-to-play

- Home: an Event Mode section ("One QR for the whole night") with the
  welcome, game and leaderboard steps; the hero and FAQ mention it.
- How to play: an Event Mode section after the night steps; host tips for
  late guests and Survey Says in an event.

### Tests

- Convex: a guest joins once and is in the next two player games without
  rejoining; a seat game reuses the event token; a room code redirects to its
  event; placings add up on the leaderboard; another host can't touch the
  event; the TV and phone event views hold nothing hidden.
- Engine: each game's `placings`.

### If time runs short

Cut in this order: event branding beyond the host's look, removing guests,
the end-of-event summary beyond the leaderboard. The lineup, one-time join,
TV transitions and leaderboard are the feature and stay.

## Decided

- Survey Says keeps two buzzer phones in an event; the rest of the room
  watches and shouts.
- Packs are picked when each game starts, on its own setup screen, not when
  the lineup is planned.
