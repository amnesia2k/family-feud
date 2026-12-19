# M3 working plan: the platform layer

M3 turns PartyDeck from "Survey Says plus coming-soon cards" into a platform
that any game plugs into. The exit test (platform-plan.md › M3): **a stub
second game runs in a room without copying any Survey Says code.**

Risk R5 drives the order: extract the platform from two real games (Survey
Says and the stub), not from theory. Each step below is its own commit and
leaves the app working.

## Steps

| # | Step | What changes |
|---|---|---|
| 1 | **Move Survey Says into `src/games/survey-says/`** | `git mv` of the engine, types, views, protocol, rules, pack code and starter pack. Platform-wide pieces (look, avatars, Ack) go to `src/platform/`. Imports follow; no behaviour change. |
| 2 | **Game plugin contract + registry** | `src/platform/game-plugin.ts` types a game: create, apply, host/display/player views, timers, join mode. `src/games/registry.ts` lists plugins. Survey Says implements it. Convex `rooms` and timers dispatch through the registry, so no Convex function names a game. Rooms and packs get an optional `gameId` (missing means `survey-says`, so existing rows need no migration). |
| 3 | **Generic participants and one join flow** | A `participants` table (hashed token, name, avatar, optional seat) replaces `teamSessions`. A game declares how phones join: claim a team seat (Survey Says) or join as a player (most other games). `/join/[code]` shows the right controller for the room's game. Presence uses participant IDs. **Done:** no copy was needed; `teamSessions` stayed read-only so phones that joined before the deploy kept working, and was dropped on 2026-12-19 once those rooms had aged out. |
| 4 | **Shared shells** | Host console frame, player controller frame and display stage frame in `src/platform/shells/`, taken from the Survey Says screens. `/host/[room]`, `/display/[room]` and `/join/[code]` render the room's game inside them through a client registry. **Done:** `host-shell`, `display-shell` and `player-shell` load the room and handle loading, no access and unknown codes; `src/games/client-registry.tsx` lazy-loads each game's `Host`, `Display` and `Player` screens (`src/games/<id>/screens/`). |
| 5 | **Shared building blocks** | Deadline timers (engine helper + scheduler hook in the platform), a leaderboard helper, and packs filtered by `gameId`. **Done:** `src/platform/deadline.ts` and `leaderboard.ts` (tested); `convex/packs.ts` serves any game through its `PackFormat` (blank, validate, detail...), new packs store `gameId`, and Survey Says' list also reads pre-M3 rows with none. |
| 6 | **Events** | An `events` table; every room belongs to one. Creating a room with no event makes one ("Survey Says · 12 Dec"). Event screens come in M6. **Done:** `rooms.create` takes an optional `eventId` (the host's own) and the browser's `timeZone` to date a new event; rooms made before this have no event. An account purge removes events last. |
| 7 | **Stub game: Quick Poll** (dev only) | The host asks a question with options, players vote from their phones before a deadline, the board reveals the tally. Uses player join, a timer, a hidden-until-reveal view and avatars, with its own engine and tests, and no Survey Says imports. Hidden in production until a real game replaces it. **Done:** `src/games/quick-poll/` (engine, views, plugin, screens, tests), no Survey Says imports. Rooms need `PARTYDECK_DEV_GAMES=1` on the Convex deployment (dev only); `/host/games/quick-poll` 404s in production. `convex/quick-poll.test.ts` runs a whole poll through the platform functions. |

## Rules for the move

- Pure engines stay pure and tested. Platform code never handles `unknown`
  game state: the registry is typed per game, and only `rooms.state` in the
  schema is `v.any()`.
- No Convex function, page or shell imports from `src/games/<id>/` except
  the two registries (server and client).
- Hidden information is still filtered on the server, now per plugin view.
  Each game gets a test asserting what the board and phones must not see.
- Data changes are additive (optional fields) unless a step says otherwise;
  dropping `teamSessions` later is the only destructive change, and it waits
  for a go-ahead.

## Decided

- D5 (repo shape): grow this repo. The rename waits for the platform name (D4).
- The stub is Quick Poll because it exercises every platform piece (player
  join, timer, hidden data, avatars) and can grow into Release 2's voting
  games (Most Likely To, Would You Rather).
