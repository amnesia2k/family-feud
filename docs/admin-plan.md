# Admin dashboard plan

**Status: planned, not started.** Nothing here is built yet. It is written
down now so later work (events, pilots, billing) records the data the
dashboard will need.

## Goal

A private page where the platform owner sees how PartyDeck is doing:
- how many hosts and guests there are;
- what is being played right now;
- which games people play most;
- whether anything is failing;
- once billing exists, who pays.

It is for one or two people, not for hosts. It never shows a guest's
private data, and it never lets the admin change a host's games.

The metrics come from section 10 of the direction doc
([digital-party-games-platform-plan.md](../digital-party-games-platform-plan.md))
and from what the codebase stores today.

## Who can open it

- Admins are listed by Clerk user ID in a Convex env var,
  `PARTYDECK_ADMIN_CLERK_IDS` (comma-separated). It is set per deployment,
  so dev and prod have separate lists, and changing it needs no code change
  or deploy.
- One helper, `requireAdmin(ctx)` in `convex/model/auth.ts`, checks the
  caller's `subject` against the list. Anyone else gets
  `ConvexError({ code: 1005 notAdmin })`. Every admin query calls it first.
- The page is hidden in layers. Only the first protects the data; the rest
  keep the page from being found:
  1. **The server check.** Every admin query calls `requireAdmin` first, so
     even someone who finds the page and calls the functions by hand gets
     nothing.
  2. **A 404 for everyone else.** `src/proxy.ts` (`clerkMiddleware`) checks
     the signed-in user against the same allow-list and rewrites anyone
     else, signed in or not, to the normal "not found" page. To an outsider
     the page does not exist.
  3. **A secret path.** The page is not at `/admin`. Its real path comes
     from a server env var (for example `PARTYDECK_ADMIN_PATH=/ops-<random>`)
     and the proxy rewrites it to the internal route, so `/admin` itself
     returns 404 and the path can be changed without a deploy of new code.
  4. **Nothing points to it.** Not in the sitemap, and not in `robots.txt`
     either (a `Disallow` line would advertise it). No link from any page.
     Its code is its own route chunk, so nothing about it ships to other
     pages. Responses carry `X-Robots-Tag: noindex`,
     `Cache-Control: no-store` and `Referrer-Policy: no-referrer`, so the
     path doesn't leak to sites the admin page links to.
  5. **Extras:** every admin page view is logged (who, when), and a session
     older than a set age has to sign in again before the page opens (Clerk's
     free plan has no second factor to ask for).
- Admin queries are read-only. Any admin *action* added later (for example,
  removing an abusive pack) is its own mutation, is logged, and is asked
  about first (AGENTS.md: changes to auth).

## Metrics

Each metric is marked by whether today's data can already answer it.

- **Now:** the data exists and only needs a query.
- **Needs data:** a field or event has to be recorded first (see "Data to
  start recording").
- **Later:** depends on a feature that isn't built yet.

### Live right now (refreshes in real time)

| Metric | Source | Status |
|---|---|---|
| Rooms in play now (not ended, touched in the last ~15 min), split by game | `rooms` (`updatedAt`, `gameId`, game state's stage) | Now, but needs an index on `updatedAt` |
| Guests connected now | Presence component (`convex/presence.ts`), summed over live rooms | Now |
| Hosts online now (hosts with a live room) | Live rooms' `ownerId` | Now |
| TV / display screens connected | Presence | Needs data (presence doesn't yet say whether a session is a TV or a phone) |

### Hosts

| Metric | Source | Status |
|---|---|---|
| Total hosts, new hosts per day / week / month | `users._creationTime` | Now |
| Active hosts (ran a game in the last 7 / 30 days) | `rooms` by owner and date | Now |
| Hosts who came back (ran games on two or more days) | `rooms` | Now |
| Hosts who play more than one game type | `rooms.gameId` per owner | Now |
| Custom packs made, per game; custom vs starter packs played | `packs`, room state's pack ID | Now |
| Pictures stored, and pictures per host | `images` table, Cloudinary usage API | Now |
| Accounts deleted | Clerk webhook | Needs data (count deletions in `stats`) |

### Guests

| Metric | Source | Status |
|---|---|---|
| Total guest joins, joins per day | `participants.createdAt` | Now |
| Average guests per room / per event | `participants` by room | Now |
| Biggest rooms | `participants` by room | Now |
| Unique guests across rooms | — | Later: guests have no identity across rooms until M6 Event Mode |
| Join success rate (opened the join page vs actually joined) | — | Needs data (count join-page opens) |
| Drop-off (joined but left before the game ended) | Presence + `participants` | Needs data |

### Games

| Metric | Source | Status |
|---|---|---|
| Top games by rooms started (day / week / all time) | `rooms.gameId` | Now |
| Top games by guests who played | `participants` joined to `rooms` | Now |
| Games started vs finished (% that reach the end screen) | Room state's stage | Needs data (record `startedAt` / `endedAt`) |
| Average game length | Same | Needs data |
| Most played packs | Room state's pack ID | Now (slow); better with a recorded `packId` |
| Settings used (Quiz Race team mode, 2-Step Join, ...) | Room state | Now (slow) |
| Events created, games per event | `events`, `rooms.eventId` | Now |

### Reliability

| Metric | Source | Status |
|---|---|---|
| Rejected commands per day, by code (stale, locked, ...) | `actions.result` (kept 24h) | Needs data: roll up before the daily prune |
| Server errors | Convex logs / insights | Link out to the Convex dashboard |
| Timer misfires (a deadline that fired late or not at all) | Scheduled functions | Needs data |
| Cloudinary storage and bandwidth vs free-tier limits | Cloudinary Admin API `usage` | Now (behind `ImageStore`, rule 2) |
| Convex and Clerk usage vs free-tier limits | Their dashboards | Link out |

### Money

| Metric | Source | Status |
|---|---|---|
| Paid hosts, free-to-paid conversion | Billing | Later: no billing yet (roadmap Phase 7) |
| Revenue per day / month, revenue per paid event | Billing | Later |
| Subscription retention, cancellations | Billing | Later |
| Corporate package enquiries | Contact form | Later |

When billing is designed, its webhook should update the `stats` counters
too, so the Money panel needs no table scans.

## How the numbers are counted

Counting whole tables on every page load works for a few hundred rows, then
gets slow and costly. So:

1. **Live numbers** (rooms in play, guests connected) are small reactive
   queries over recent rows only. They use an index on `updatedAt`, so they
   stay cheap however many old rooms exist.
2. **Totals** (hosts, rooms per game, joins, packs) are running counters,
   updated in the same mutation that creates the row. Use the
   `@convex-dev/aggregate` component, or a small `stats` table of sharded
   counters if that is all we need. Decide when building (check the
   component docs in `node_modules/convex/docs` then).
3. **Trends** (per day / week / month) come from a nightly cron. It writes one
   `dailyStats` row per day: new hosts, rooms by game, joins, games
   finished, rejected commands by code, pictures stored. Charts read those
   rows: one row per day, never a scan. The cron runs **before** the `actions`
   prune (03:00 UTC), so it can count yesterday's rejected commands.
4. **A one-off backfill** fills `dailyStats` and the counters from existing
   rows when this ships (an internal mutation run by hand on dev, then prod,
   in batches).

## Data to start recording

Small changes to make *before* the dashboard is built, because history
can't be recovered later. Each can ride along with other work.

**Done (Phase 1):**

- `rooms`: `packId` (set when the game is made from a pack), and `startedAt`
  / `endedAt`, stamped by `runCommand` the first time the plugin's
  `summary().phase` leaves `lobby` and the first time it is `finished`.
  Rooms made before this have none of them.
- `rooms`: index `by_updated` for "live now".
- `metrics`: daily counters, sharded 8 ways so a crowd joining at once
  doesn't contend on one row (`convex/model/metrics.ts`, `countEvent`). Each
  is bumped in the same mutation as the thing it counts:
  `accounts.created`, `accounts.deleted` (Clerk webhook), `guests.joined`,
  `join.opened` (once per room per browser session, from the join page,
  only for codes of real rooms), and `rooms.created.<game>`,
  `rooms.started.<game>`, `rooms.finished.<game>`.
- Presence session kind needed no change: the TV's presence ID is
  `display` and every other ID is a phone (seat or participant), and the
  host page doesn't join presence.

`join.opened` is a public mutation with no sign-in, like the join page, so
someone could inflate it on purpose; treat it as a rough number.

## Screens

One page, `/admin`, built from the existing UI kit (`src/components/ui/`) and
theme tokens, with `<ModeToggle />`:

1. **Now:** big numbers for rooms in play, guests connected and hosts
   online, plus a live list of rooms with: game, guest count, how long it
   has run. No room codes or guest names.
2. **Growth:** hosts, rooms and guest joins over time (7 / 30 / 90 days),
   with new hosts against returning hosts.
3. **Games:** top games and top packs; started vs finished; average length;
   settings used.
4. **Health:** rejected commands by code, timer misfires, usage against the
   free-tier limits (Cloudinary, Convex, Clerk), with a warning at 80%.
5. **Money** (after billing): paid hosts, revenue, conversion, churn.

Charts follow the project's chart rules when they are built. Every number
can be downloaded as CSV (use the formula-safe `csvCell` already used by
the Quiz Race host report).

## Privacy

- Guests: counts only. No names, avatars or tokens ever reach the admin
  page.
- Hosts: the admin sees counts per host. Any per-host detail (email, packs)
  stays off the dashboard unless it is needed for support, and then it is a
  separate, logged lookup.
- Deleted accounts: their rows are purged as today. The daily totals keep
  only anonymous numbers.

## Phases

| # | Phase | When |
|---|---|---|
| 1 | Start recording the missing data (list above) | Done, Dec 2026 |
| 2 | `requireAdmin`, the hidden admin page (see "Who can open it"), Now + Growth + Games panels from live queries and counters | Before M7 pilots, so the pilots can be watched live |
| 3 | `dailyStats` cron, backfill, trend charts, Health panel, free-tier warnings | During M7 |
| 4 | Money panel | With billing (roadmap Phase 7) |

## Open questions (defaults chosen; revisit when building)

- **Admin list in env vs a Clerk role:** env is simpler and needs no Clerk
  setup. Move to a Clerk role (`publicMetadata.role`) if non-developers ever
  need admin access.
- **Aggregate component vs own counters:** pick when phase 2 starts.
- **Email alerts** (free tier at 80%, error spikes): useful but needs an
  email service behind an interface (rule 2). Not in the first version.
