# Convex functions

Every function the backend exposes: this project's equivalent of the
playbook's `ENDPOINTS.md`. The browser calls the public ones directly through
the Convex client (`api.<module>.<name>`). Internal ones run only from other
functions, crons and the scheduler. Update this list in the same change as
the function.

Errors: bad input and auth throw `ConvexError({ code, message })` with the
numeric codes in `convex/model/errors.ts` (1xxx auth, 2xxx validation, 3xxx
resource, 9xxx system). Game commands return an Ack `{ ok, error, code }`
instead, because a rejected move is normal play.

**Who can call** means:
- **Host:** signed in through Clerk.
- **Room host:** must also own the room or pack.
- **Phone:** holds a participant token.
- **Public:** anyone.

## rooms (`convex/rooms.ts`)

| Function | Kind | Who can call | What it does |
|---|---|---|---|
| `create` | mutation | Host | Start a new game of `gameId` from a pack (built-in or the host's own), inside an event; in an Event Mode event it joins the end of the lineup and waits in its lobby |
| `mine` | query | Host | The host's recent games, newest first |
| `page` | query | Host | Every room the host made, a page at a time (My Rooms) |
| `hostRoom` | query | Room host | Everything the host console shows, hidden answers included (and its Event Mode event, if any); others get a status, not data |
| `displayRoom` | query | Public | The TV board: each game's display view, with hidden information left out |
| `command` | mutation | Room host | Apply one host command; returns an Ack |
| `expireTimer` | internal mutation | Scheduler | Ends a countdown when its deadline passes |

## participants (`convex/participants.ts`)

| Function | Kind | Who can call | What it does |
|---|---|---|---|
| `joinInfo` | query | Public | What the join screen needs before a phone picks a seat or a name, and the event code when the game is part of an Event Mode event |
| `join` | mutation | Public | Take a team seat or join as a player; returns the phone's secret token once. An event guest's token is kept, so one token works all night |
| `view` | query | Phone | The phone's own view of the game (`revoked` if it lost its place) |
| `command` | mutation | Phone | A buzz, answer, vote or verify; returns an Ack |
| `setAvatar` | mutation | Phone | Change the phone's avatar |
| `release` | mutation | Room host | Free a phone's place; its token stops working at once |

## events (`convex/events.ts`)

Event Mode: one join code for a night of games, and one leaderboard.

| Function | Kind | Who can call | What it does |
|---|---|---|---|
| `create` | mutation | Host | Start an Event Mode event with its own join code |
| `mine` | query | Host | The host's Event Mode events, newest first |
| `hostEvent` | query | Event host | The event console: games, standings, TV screen; others get a status |
| `bar` | query | Event host | The event bar on a game console: game N of M, what's on, what's next |
| `start` | mutation | Event host | Start the night: the first unplayed lineup game goes on |
| `next` | mutation | Event host | Next game: the next unplayed lineup game goes on |
| `playNext` | mutation | Event host | Move a game straight after the one on now |
| `move` | mutation | Event host | Move a game one place earlier or later in the lineup |
| `removeGame` | mutation | Event host | Take an unplayed game out of the lineup (deletes its room) |
| `setScreen` | mutation | Event host | What the TV shows (welcome, game, break, results), optionally which game |
| `end` | mutation | Event host | End the event: the TV shows the results, no new guests or games |
| `reopen` | mutation | Event host | Reopen an ended event |
| `rename` | mutation | Event host | Rename the event |
| `removeGuest` | mutation | Event host | Remove a guest; their phone leaves the event |
| `lookup` | query | Public | Whether a join code is an event, with its name and look |
| `join` | mutation | Public | Join the event with a name and avatar; returns the guest's token once |
| `guest` | query | Guest | The guest's phone: the game on now, their points and the board (`revoked` if removed) |
| `display` | query | Public | The event TV: screen, game on now, leaderboard and recent guests |

## packs (`convex/packs.ts`)

| Function | Kind | Who can call | What it does |
|---|---|---|---|
| `list` | query | Host | One game's built-in packs, then the host's own |
| `listAll` | query | Host | Every pack across all games (the Packs page) |
| `gameOf` | query | Host | Which game a pack belongs to, so the right editor opens |
| `get` | query | Host (own or built-in) | One pack for the editor, with its validation issues |
| `create` | mutation | Host | A new pack: blank, a copy, imported JSON, or a builder draft |
| `save` | mutation | Host (own pack) | Save a draft; drafts may be incomplete |
| `remove` | mutation | Host (own pack) | Delete a pack |

## media (`convex/media.ts`)

| Function | Kind | Who can call | What it does |
|---|---|---|---|
| `config` | query | Public | How screens build picture URLs, or null if pictures aren't set up |
| `signUpload` | action | Host | A signed one-picture upload to Cloudinary, under an ID the server picks (120 per host per hour) |
| `recordUpload` | internal mutation | `signUpload` | Records the picture before the browser may upload it |
| `dueImages` | internal query | `collect` | Pictures due a check, and whether each is still in use |
| `settle` | internal mutation | `collect` | Forgets deleted pictures; schedules the next check of the rest |
| `collect` | internal action | Hourly cron | Deletes pictures no pack or recent room uses from Cloudinary |

## metrics (`convex/metrics.ts`)

Daily counters for the admin dashboard; see [admin-plan.md](admin-plan.md).
Other counters are bumped inside the mutations they count (`countEvent` in
`convex/model/metrics.ts`).

| Function | Kind | Who can call | What it does |
|---|---|---|---|
| `joinOpened` | mutation | Public | Counts a phone opening a real room's join page (sent once per room per browser session) |

## admin (`convex/admin.ts`)

The admin dashboard. Every function calls `requireAdmin` (Clerk ID in the
Convex env `PARTYDECK_ADMIN_CLERK_IDS`, else `1005 notAdmin`). Guests are
counts only: no room codes, names or tokens.

| Function | Kind | Who can call | What it does |
|---|---|---|---|
| `live` | query | Admin | Rooms active in the last two hours that haven't finished, with phones and TVs connected |
| `growth` | query | Admin | Daily counters for the last 7 or 30 days, and the number of hosts |
| `games` | query | Admin | Rooms, starts, finishes and average length per game, and the packs played most (latest 200 rooms in 30 days) |
| `visits` | query | Admin | Admin visits in the last 30 days: one row per person (count, last visit) and the latest six |
| `pruneVisits` | internal mutation | Daily cron | Deletes admin visits older than 90 days |
| `noteVisit` | mutation | Admin | Logs an admin opening the dashboard |

## users (`convex/users.ts`)

| Function | Kind | Who can call | What it does |
|---|---|---|---|
| `me` | query | Public | The signed-in host's profile, or null |
| `setLook` | mutation | Host | Save the host's fonts and palette; their rooms update live |
| `ensure` | mutation | Host | Create the host's row if Clerk's webhook hasn't yet |
| `upsertFromClerk` | internal mutation | Clerk webhook | A host signed up or changed their profile |
| `removeFromClerk` | internal mutation | Clerk webhook | A host deleted their account; starts the purge |
| `purgeOwnerData` | internal mutation | Scheduler | Deletes a removed host's packs, games and events in batches |

## presence (`convex/presence.ts`)

| Function | Kind | Who can call | What it does |
|---|---|---|---|
| `heartbeat` | mutation | Public (checked room token) | Marks a phone or TV as connected |
| `list` | query | Public (room token) | Who is connected to a room |
| `disconnect` | mutation | Public | Marks a session as gone |

## time (`convex/time.ts`)

| Function | Kind | Who can call | What it does |
|---|---|---|---|
| `now` | mutation | Public | The server's clock, so countdowns agree with server deadlines |

## crons (`convex/crons.ts`)

| Function / job | Schedule | What it does |
|---|---|---|
| `pruneActions` ("prune command results") | daily 03:00 UTC | Deletes command results older than 24 hours |
| `media.collect` ("collect unused pictures") | hourly at :17 | See media above |
| `admin.pruneVisits` ("prune admin visits") | daily 03:10 UTC | See admin above |

## HTTP (`convex/http.ts`)

| Route | Method | Caller | What it does |
|---|---|---|---|
| `/clerk-users-webhook` | POST | Clerk (signed with `CLERK_WEBHOOK_SECRET`) | Keeps `users` in sync; a deleted account purges the host's data |
