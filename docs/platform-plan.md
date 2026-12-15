# Platform Plan

This is the working plan for turning Family Feud into a multi-game party and event platform. The task list that tracks it is [`TODO.md`](./TODO.md).

**Source documents**
- [`digital-party-games-platform-plan.md`](../digital-party-games-platform-plan.md): product direction, the full game catalogue, naming, monetisation and the long-range roadmap. That document explains *why*. This one explains *how* and *in what order*.
- [`rules-decisions.md`](./rules-decisions.md): Family Feud rulings encoded by the engine.
- [`deploy.md`](./deploy.md): current production deployment.

The direction document refers to a separate `family-feud-clerk-convex-migration-plan.md`. That file was never written, so its contents are folded into Milestones 1 and 2 below.

---

## 1. Decisions already made

| Area | Decision |
|---|---|
| Product | One platform with an event shell and a library of games. It is not a set of separate mini-apps. |
| Flagship | Family Feud stays live and stable throughout. |
| Host identity | **Clerk**, using **custom flows only**. We build our own sign-in, sign-up, verification, reset and profile screens with Clerk's hooks. No prebuilt Clerk UI components (`<SignIn />`, `<SignUp />`, `<UserButton />`, `<SignInButton />` and so on). |
| Backend | **Convex**: data, server functions, realtime subscriptions and scheduled functions (timers). |
| Guests | Guests never create accounts. They join with a QR code or room code and get a guest session token. |
| Public display | Read-only and filtered on the server. It never receives hidden answers, roles or private submissions. |
| Game catalogue | 35 games in 5 releases (see the direction doc, section 2). Release 1 is Family Feud, Kahoot-style Quiz Race, Heads Up & Charades, Pictionary and Never Have I Ever. |
| Naming | Trademarked game names are internal working names only. Generic public names are chosen before a public or paid launch. |

---

## 2. Where we are starting from

| Part | Today | Notes for the migration |
|---|---|---|
| Game logic | `src/shared/engine.ts`: a pure reducer (`applyCommand`) with 1,000+ lines of tests | **Keep.** It runs unchanged inside Convex mutations. This is the biggest asset. |
| Commands | `src/shared/protocol.ts`: Zod discriminated unions for host, team and system commands | Keep. These become Convex mutation arguments, validated with Zod or converted to Convex validators. |
| Role views | `src/shared/views.ts`: host, team and display views | Keep. These become Convex query return values, so filtering happens on the server. |
| Rules | `src/shared/rules.ts`: per-game rules and presets | Keep unchanged. |
| Room manager | `server/rooms.ts`: in-memory map, a promise queue per room, `setTimeout` timers | **Replace.** Convex mutations are serialisable transactions, which replaces the per-room queue. Scheduled functions replace `setTimeout`. |
| Persistence | `server/db.ts`: SQLite tables `rooms`, `room_hosts`, `team_sessions`, `actions`, `packs` | Replace with Convex tables and migrate packs (and anything else worth keeping). |
| Auth | `server/auth.ts`: device-bound moderator cookie, team cookies, recovery codes | Hosts move to Clerk. Teams/guests keep token-based sessions, stored in Convex as hashes. |
| Realtime | Socket.IO in `server/socket.ts` | Replace with Convex `useQuery` subscriptions. |
| Server | Custom Node server (`server/index.ts`) | Can be removed once Socket.IO is gone. Next.js then runs as a standard app. |
| Deploy | Docker + GitHub Actions + SQLite volume | Vercel for the Next.js app (D3). Convex hosts the backend. |

---

## 3. Target architecture

```
Browser (host)      ── Clerk custom flows (hooks) ──▶ Clerk Frontend API
      │                                                     │ JWT
      ▼                                                     ▼
Next.js 16 app ── ConvexProviderWithClerk(useAuth) ──▶ Convex
Browser (guest)  ── guest token as an argument ────────▶  ├─ mutations: authoritative game actions
Browser (display) ── room code, read-only queries ─────▶  ├─ queries: role-filtered views
                                                          ├─ scheduler: timers and deadlines
                                                          └─ tables: users, events, rooms, participants, gameSessions, packs…
```

### 3.1 Host auth with Clerk custom flows

This is fully supported. Clerk calls it "custom flows": you build the UI and Clerk's React hooks call Clerk's API for you.

- `<ClerkProvider>` stays in the layout. It is a context provider, not a UI component, and the hooks need it.
- Sign up: `useSignUp()` → `signUp.password({ emailAddress, password })` → `signUp.verifications.sendEmailCode()` → `signUp.verifications.verifyEmailCode({ code })` → `signUp.finalize({ navigate })`.
- Sign in: `useSignIn()` → `signIn.password({ emailAddress, password })`, then branch on `signIn.status` (`complete`, `needs_second_factor`, `needs_client_trust`) → `signIn.finalize({ navigate })`.
- Errors: show per-field messages from `errors.fields.*`, and disable buttons while `fetchStatus === 'fetching'`.
- These hook shapes are for `@clerk/nextjs` v7+. Older SDKs use the legacy API from `@clerk/nextjs/legacy`. Use the current API.
- We also build these screens ourselves: forgot/reset password, Google OAuth (if chosen), sign out (`useClerk().signOut()`), and a profile/settings page (`useUser()`).
- Server side: `clerkMiddleware` goes in **`proxy.ts`** (Next.js 16 renamed `middleware.ts` to `proxy.ts`; see `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md`). Server components use `auth()` from `@clerk/nextjs/server`.
- Convex: turn on the Clerk "Convex integration" in the Clerk dashboard and set `CLERK_JWT_ISSUER_DOMAIN` on the Convex deployment. Declare the provider in `convex/auth.config.ts`, and wrap the app in `ConvexProviderWithClerk` with `useAuth`. That integration uses no Clerk UI components. Server functions read the host with `ctx.auth.getUserIdentity()`.

### 3.2 Guest sessions

- A guest joins with a room code and display name. A mutation creates a `participants` row holding a **hashed** token and returns the raw token once.
- The client keeps the token in `localStorage`, keyed by room, and passes it to every guest mutation or query. Convex has no cookies, and guests have no Clerk identity.
- Every guest function hashes the token and looks up the participant before doing anything.
- Reconnecting means loading the token and re-subscribing. The host can revoke a participant, which deletes the token hash.

### 3.3 Game action guarantees

The current room manager provides these guarantees. They must survive the move to Convex:

| Guarantee | How Convex provides it |
|---|---|
| Two simultaneous actions can't corrupt state | Mutations are serialisable transactions and retry on conflict |
| Duplicate requests don't apply twice | An `actionId` on every command, deduplicated through an `actions` table (same idea as the SQLite `actions` table) |
| Stale actions are rejected | A `revision` check, as today |
| Only allowed actors act | Each mutation checks host identity (Clerk) or the guest token, plus the role |
| Hidden information stays hidden | Queries return `views.ts` output for the caller's role only |
| Reconnecting clients get the current view | Queries are reactive, so re-subscribing returns the latest state |

### 3.4 Timers

- Store a `deadline` timestamp in game state. Clients render countdowns locally from that deadline.
- When a deadline is set, call `ctx.scheduler.runAt(deadline, internal.games.expire, { sessionId, timerId })`. The handler ignores the call if `timerId` no longer matches, which means the timer was cancelled or reset.
- Never write to the database once per second for a countdown.

### 3.5 Game plugin contract

Every game is a module with the same shape, typed separately for each game. The platform code never handles `unknown` game state.

```
convex/games/<game-id>/     server: commands (mutations), views (queries), timers
convex/model/               data-access helpers shared by functions (the playbook's repositories)
src/games/<game-id>/        engine (pure reducer), types, rules, views, tests, components/
src/features/<domain>/      platform slices: auth, events, rooms, packs, participants
src/app/                    routing only: thin pages that render one feature or game component
```

- The engine stays pure and runs under `node --test`, exactly like the current `engine.ts`.
- The platform owns events, rooms, participants, timers, scoring hooks and the display shell.
- A game owns its rules, state, actions, validation, views and scoring.

### 3.6 Conceptual data model (to be refined in M1)

`users`, `events`, `eventGames`, `rooms`, `participants`, `teams`, `gameSessions`, `actions`, `packs`, `eventResults`. Start with only the tables Family Feud needs, then add event-level tables in M3.

---

## 4. Milestones

Each milestone produces something that works before the next one starts. "Roadmap phase" refers to the phases in the direction document.

### M0. Baseline and setup (roadmap Phase 0)
Confirm the current state and prepare the tools.
- Make sure the existing engine and integration tests pass, and record their coverage gaps.
- Document current production: data volume, backups, restore steps and logs.
- Back up the production SQLite file and test restoring it.
- Create Clerk (dev) and Convex (dev) projects. Connect both MCP servers.
- Decide the open questions D1, D2 and D3 (section 6).

**Exit criteria:** Tests pass, a backup has been restored successfully, and Clerk and Convex dev environments exist.

### M1. Convex backend for Family Feud (roadmap Phase 1, part 1)
Move persistence, actions, views and timers to Convex. Users should see no change in the game.
- Add Convex to the repo and write a schema for the tables Family Feud needs.
- Port room creation, team join and guest sessions to Convex.
- Wrap `applyCommand` in mutations with auth, revision checks and `actionId` deduplication.
- Serve host, team and display views as queries filtered by role.
- Move answer clock and Fast Money timers to scheduled functions.
- Port packs: CRUD and the starter pack.
- Write a migration script from SQLite to Convex for packs (and rooms only if worth keeping).
- Test concurrency, duplicate actions, reconnects, timers and hidden-data leaks.

**Exit criteria:** A full game, including Fast Money and Sudden Death, runs entirely on Convex in dev.

### M2. Clerk host auth and cut-over (roadmap Phase 1, part 2)
- Build custom auth screens: sign up, verify email, sign in, MFA/client trust, forgot password and sign out. Add Google OAuth if D1 says so.
- Add a profile/settings page.
- Add `proxy.ts` with `clerkMiddleware` to protect host routes.
- Make host functions in Convex require `ctx.auth`, so rooms and packs belong to Clerk users.
- Give existing hosts a way to claim migrated packs.
- Remove Socket.IO, the custom server and the SQLite code paths.
- Deploy to staging, rehearse a real game on phones over mobile data, then switch production over. Keep the old deployment available for rollback.

**Exit criteria:** Production runs on Clerk and Convex, the old stack is retired, and rollback has been tested.

### M3. Extract the platform layer (roadmap Phase 2)
- Introduce host-owned `events`. A room belongs to an event.
- Build generic participants and teams (not just Feud's fixed A/B teams), with one join flow by QR code or room code.
- Build shared shells: host console frame, player controller frame and display stage frame.
- Define a game registry and plugin contract (section 3.5). Turn Family Feud into the first plugin.
- Add shared building blocks: timers, scoring and leaderboard, and content packs with a `gameId`.

**Exit criteria:** A stub second game can run in a room without copying any Family Feud code.

### M4. Release 1 games (roadmap Phase 3)
Build these in order. Each one is a plugin with an engine, tests, a host panel, a player controller and a display stage.
1. **Kahoot-style Quiz Race.** Build the shared quiz engine and question-pack format here; Live Trivia reuses them later.
2. **Heads Up & Charades** (live as Guess the Word). One engine with two modes, private prompts, a timer, correct/pass and team rotation.
3. **Never Have I Ever.** Statement packs, individual responses, tallies and optional lives.
4. **Pictionary.** Drawing canvas, stroke streaming to the display, guess matching and turn rotation. This one carries the highest technical risk (see R2).

Each game also needs a starter content pack, with Nigerian-flavoured categories included.

**Exit criteria:** All five Release 1 games are playable end to end on phones and a TV.

### M5. Game library and lobby (roadmap Phase 4)
- Catalogue page with descriptions, player counts and supported formats.
- A host can pick a game, choose and preview a pack, configure it and start.
- Pack management for every game type: create, duplicate, import and export.

**Exit criteria:** A host can discover, configure and start any Release 1 game from a single product.

### M6. Event Mode (roadmap Phase 5)
- Event setup and branding, with a game sequence the host can reorder.
- Guests join once and keep the same identity across games.
- The display moves between games, with welcome, break and results screens.
- Event-wide leaderboard (configurable, including games that don't score) and an end-of-event summary.

**Exit criteria:** A host can run a multi-game event, and guests never have to rejoin.

### M7. Pilot events
- Run real events with MCs and planners, ideally at weddings, birthdays and a corporate event.
- Track the metrics in section 10 of the direction doc: joins, games started and finished, drop-off and failed actions. The owner watches them on the admin dashboard ([admin-plan.md](admin-plan.md)).
- Use the results to reorder Releases 2 to 5.

### M8. Releases 2 to 5 (roadmap Phase 6)
Release 2 comes first because it reuses the quiz, prompt and voting engines. Monetisation (roadmap Phase 7) and a marketplace (roadmap Phase 8) start only once pilots show repeat usage.

---

## 5. Risks

| # | Risk | Mitigation |
|---|---|---|
| R1 | Cut-over breaks the live flagship | Keep the old deployment running, use staging rehearsals, test rollback and back up data before migrating |
| R2 | Pictionary stroke volume is too high for a Convex write per point | Batch strokes (about every 100 ms) into a few documents per turn; prototype early in M4 |
| R3 | Convex or Clerk free-tier limits reached on event day | Limits are in §5.1; watch usage during pilots (the admin dashboard's Health panel warns at 80%) |
| R4 | Hidden data leaks to clients | Views are filtered on the server only; add a test per game that asserts what the display and player views must not contain |
| R5 | Over-generalising the game contract | Extract the platform layer from two real games (Feud plus a stub), not from theory |
| R6 | Venue networks are unreliable | Reconnect tests on throttled mobile data; deadline-based timers; idempotent actions |
| R7 | Trademarked game names | Choose generic public names before a public or paid launch |

---

### 5.1 Free-tier limits (checked 2026-12-15)

Read from each vendor's own pricing and limits pages. Check them again before
the pilots and before any paid launch, since they change.

| Service | Plan | What matters for us | When exceeded |
|---|---|---|---|
| **Convex** | Free | 1M function calls/month; 0.5 GB database; 1 GB database I/O/month; 1 GB file storage and 1 GB egress; 20 GB-hours action compute; 1,000 concurrent sessions; 16 concurrent queries and 16 mutations; 8 scheduled jobs at once | No charges. Convex emails as you near a cap; past it, writes may fail, and a deployment that stays over may return errors. "Starter" has the same allowance but bills overage instead of capping. |
| **Clerk** | Hobby | 50,000 monthly *retained* users per app (users who come back 24h+ after sign-up); custom domain included. Not included: removing "Secured by Clerk", MFA, passkeys, SMS codes, custom email templates; sessions fixed at 7 days; up to 3 social logins | One month's grace, then Pro ($25/month + $0.02 per user over 50,000). |
| **Cloudinary** | Free | 25 credits/month, where 1 credit = 1 GB stored, or 1 GB delivered, or 1,000 transformations; 10 MB per image (we cap uploads at 5 MB); Admin API 500 calls/hour (the clean-up job uses at most ~10) | Soft limit: Cloudinary contacts you to upgrade. |
| **Vercel** | Hobby | 1M function invocations, 100 GB data transfer, 1M edge requests, 5,000 image optimisations per month; 45 min per build | The project is **paused** until the next cycle or an upgrade. Also: Hobby is for **personal, non-commercial use only** (terms §4). Paid events or charging hosts need Vercel Pro first. |

Where an event day hurts first: Convex's 1,000 concurrent sessions (every
phone, TV and host tab holds one) and 16 concurrent mutations. A 200-guest
wedding is well inside them. Vercel's commercial-use rule is the one that
blocks a paid launch, not a usage number.

## 6. Open decisions

| # | Decision | Needed by |
|---|---|---|
| D1 | ~~Host sign-in methods~~ **Decided:** email + password (verified by email code) and Google | M2 |
| D2 | ~~Which SQLite data to migrate~~ **Decided:** none. It was test data owned by device cookies, which can't be tied to accounts | M1 |
| D3 | ~~Hosting for the Next.js app once the custom server is gone~~ **Decided:** Vercel. The VPS deploy is disabled until the move | M2 |
| D4 | Platform name (shortlist: GatherPlay, Playtide, OyaPlay) | Before public launch |
| D5 | Repo shape: grow this repo, or rename it once the platform layer is extracted | M3 |

---

## 7. Working conventions

The house rules come from the playbook, copied into this repo: [`AGENTS.md`](../AGENTS.md) (entry point, the ten rules and the "This project" section), [`CODEBASE.md`](../CODEBASE.md), [`ARCHITECTURE.md`](../ARCHITECTURE.md) and [`stacks/`](../stacks/) (`frontend.md`, `nextjs.md`, `personalization.md`). Where they assume a Nest API, the "Differs from the playbook" list in `AGENTS.md` says how they map to Convex and Clerk.

The points that matter most for this plan:

- **Read the installed docs first.** Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code. Before writing Convex code, read `node_modules/convex/docs/what-to-use-when.md`. Use the Clerk and Convex MCP servers to check current APIs and dev deployments.
- **Thin edges, pure middle.** Convex functions validate, authorise and call pure engines. Each game's engine is pure and tested (`src/games/<game-id>/<game-id>-engine.test.ts`), as Family Feud's is today.
- **Everything is a service.** Clerk calls go through a small `src/features/auth/` layer (hooks + typed helpers). Components never call Clerk directly beyond those hooks.
- **kebab-case files everywhere.** No barrels, `@/` imports, named exports, `interface <Name>Props`.
- **Errors carry numeric codes.** Use `ConvexError({ code, message })`, and clients branch on `code`.
- **Commits** are conventional, with a plain topic scope and the why in the body: `feat(convex): store guest tokens hashed so a database leak can't hijack a phone`. Branches: `olatilewa/dev`, `feat/<topic>`, `fix/<topic>`, merged through PRs.
- **Before finishing:** run `bun run lint`, `bun run type-check`, `bun run build` and the tests for what you touched.
- **Production stays on the current stack** until M2's exit criteria are met.
