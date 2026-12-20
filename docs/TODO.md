# TODO

The task list for [`platform-plan.md`](./platform-plan.md). Tick items as they land. Each milestone's exit criteria are in the plan.

## M0. Baseline and setup
- [x] Run `bun run test`, `bun run type-check` and `bun run lint`; fix anything red
- [ ] List engine/integration coverage gaps (reconnects, duplicate actions, timers after restart)
- [x] Check current Clerk and Convex pricing and free-tier limits; note them in the plan (platform-plan.md §5.1, with Cloudinary and Vercel; checked 2026-12-15)
- [x] Create a Clerk dev application (`party-game`, `app_3NLINc642FgqfVwyySBYHw6yhjQ`): first and last name (both required), username (required; sign-in with email or username), email + password with email-code verification, Google on Clerk's shared dev credentials
- [x] Create a Convex dev project (`party-game`, EU West)
- [x] Connect the Clerk MCP server in Claude Code and confirm it lists the app
- [x] Connect the Convex MCP server in Claude Code and confirm `status` works
- [x] Copy the playbook docs in and fill in "This project" in `AGENTS.md`
- [x] Decide D1: email + password and Google
- [x] Decide D2 (no data migrates) and D3 (Vercel)

## M1. Convex backend for Family Feud
- [x] `bun add convex`, run `bunx convex dev`, add `convex/` to the repo
- [x] Commit `convex/`, `AGENTS.md`/`CLAUDE.md` changes and the Convex agent skills
- [x] Add Vitest + `convex-test` for Convex functions (`bun run test:convex`)
- [ ] Move the engine and pack tests from `node --test` to Vitest
- [x] Error codes: one `as const` code table and `ConvexError({ code, message })` helpers (`convex/model/errors.ts`; add codes as functions need them)
- [x] Schema: `rooms`, `teamSessions`, `actions`, `packs` (+ indexes)
- [x] Add `ConvexClientProvider` (client component) to the app layout (`src/features/auth/convex-client-provider.tsx`)
- [x] Mutation: create room (code generation, starter pack, rules); rooms belong to the Clerk host, replacing the device cookie and recovery code
- [x] Mutation: team join → hashed token stored, raw token returned once (kept in the phone's localStorage)
- [x] Guest token helper: hash and look up on every guest call; revoke support (`releaseTeam`)
- [x] Mutation: apply host command (Zod-validated, stage check, `actionId` dedupe, `applyCommand`)
- [x] Mutation: team buzz
- [x] Queries: host view, team view, display view (reuse `views.ts`)
- [x] Scheduled functions: answer clock and Fast Money expiry, guarded by the deadline they were scheduled for
- [x] Presence (connected teams/display) with `@convex-dev/presence`
- [x] Packs: list/get/create/update/delete/duplicate; the starter pack stays in code
- [x] Switch `/host`, `/join`, `/display` and the pack pages from Socket.IO/REST to `useQuery`/`useMutation`; join link + QR from `/join-link/[code]`
- [x] `/host/*` requires sign-in (redirect in `src/proxy.ts`)
- [x] ~~Migration script: SQLite → Convex~~ Not needed (D2): the SQLite data was test games, owned by device cookies no account can claim
- [x] Tests: duplicate `actionId`, timer expiry and reset, slot race (third phone), revoke, owner checks
- [ ] Tests: two teams buzzing in the same instant, stale stage ID from a second host tab (Olatilewa tests by hand; not a blocker)
- [x] Test: display and team views never contain unrevealed answers
- [x] Full game rehearsal in dev, including Fast Money and Sudden Death

## M2. Clerk host auth and cut-over
- [x] `bun add @clerk/nextjs` (v7+); add `<ClerkProvider>` above the Convex provider
- [x] Turn on the Clerk "Convex integration" (session token `aud: "convex"`); set `CLERK_JWT_ISSUER_DOMAIN` on the Convex dev deployment; add `convex/auth.config.ts` and declare the var in `convex/convex.config.ts`
- [x] Clerk production instance on `party-game.edumatrix.xyz` (cloned from dev: `aud: "convex"`, 8-character minimum); its issuer set on Convex prod
- [x] Clerk production DNS records added and verified (DNS, SSL, mail)
- [x] Own Google OAuth credentials on the Clerk production instance; Google sign-in works on the live domain
- [x] Swap to `ConvexProviderWithClerk` with `useAuth`
- [x] `src/proxy.ts` with `clerkMiddleware` (all routes public for now)
- [x] Protect host routes in `src/proxy.ts` (plain path check; Convex does the real access checks)
- [x] Custom page: sign up (first/last name, username, email, password + confirm → email code → `finalize`; Google sign-ups pick a username on `/sign-up`)
- [x] Custom page: sign in (`useSignIn` → `password` → email code for `needs_second_factor` / `needs_client_trust` → `finalize`)
- [x] Custom page: forgot / reset password (`/forgot-password`: email or username → email code → new password → signed in)
- [x] Custom Google OAuth button + `/sso-callback`
- [x] Account control in the host top bar: sign in link, or name + sign out (`user-menu.tsx`)
- [x] Profile/settings page (`/host/account`): name and username, emails (add, confirm by code, make main, remove), password (change, or set one for Google sign-ups), connect/disconnect Google; our own "confirm it's you" dialog for Clerk's reverification
- [x] Field errors from `errors.fields.*`; disable buttons during `fetchStatus === 'fetching'`
- [x] Move the auth forms to react-hook-form + zod with the other forms (playbook alignment)
- [x] Host mutations/queries require `ctx.auth.getUserIdentity()`; rooms and packs get `ownerId` (a `users` row)
- [x] `users` table synced by the Clerk webhook (`convex/http.ts`, `/clerk-users-webhook`), created on first visit if the webhook is late; deleting the account purges the host's packs and games
- [x] Production webhook: endpoint on the Clerk production instance, its `CLERK_WEBHOOK_SECRET` on Convex prod
- [x] Remove Socket.IO, `server/` custom server and SQLite code; `bun run dev` is `next dev`; Dockerfile and compose file deleted
- [x] Disable the VPS deploy, then delete its files once Vercel was set up
- [x] Vercel project `party-game` connected to GitHub; Convex deploy in the build (`vercel.json`); production env vars set
- [x] `party-game.edumatrix.xyz` points at Vercel; first production deploy serves it with Clerk production keys
- [ ] Rehearse on real phones over mobile data (Olatilewa; not a blocker)
- [x] Production cut-over to Vercel + Convex prod (party-game.edumatrix.xyz)
- [ ] Retire the old VPS after a stable period (Olatilewa)

## UI revamp (before production)
Plan: [ui-revamp-plan.md](ui-revamp-plan.md).
- [x] Phase 0 decisions: PartyDeck (working name), Survey Says, light + dark mode everywhere, avatars not a mascot, lobby music off by default
- [x] Phase 0: font pairing and palette picked (U6): theme tokens for both palettes in light and dark, host Display settings, per-device light/dark toggle on every screen
- [x] Phase 0: [creative-plan.md](creative-plan.md) written; `/fixtures` has a Theme switcher (palette, mode, fonts)
- [x] Password policy: Clerk enforces the 8-character minimum; upper, lower, number and special are enforced by our screens (Clerk charges for them in production)
- [x] Phase 1: tokens (radius, piece edge, motion, 8-team palette with shapes), brand kit (selection, scrollbars, form accent), buttons as pieces
- [x] Phase 1: `src/components/ui/` first set (button, chip, team badge + shapes, avatar, room code, score counter, timer ring, field, empty state) and the dev-only `/dev/components` gallery
- [x] Phase 1: stage and phone `ui/` pieces (QR card, reveal tile, leaderboard row, podium, phase transition, celebration, buzzer, code tiles, phone shell), on `/dev/components`
- [x] Phase 1: dialog and select moved into `ui/`; avatar picker (16 emoji avatars, `teams[].avatar` in the engine; picked on the join form, changeable in the phone lobby, shown on the TV, console and badges)
- [x] Avatars are Noto Color Emoji SVGs (`public/emoji/noto/`, Apache 2.0, licence in `public/emoji/LICENSES.md`), drawn by `AvatarImage` so every device shows the same picture instead of its own system emoji
- [x] New favicon and app icons in the PartyDeck mark and Midnight & Mint colours
- [x] A share card per screen (`features/share-card`): PartyDeck for the platform, plus how-to-play, join, invite (with the room code), host, packs, Survey Says, the board and sign-in/up. Link-preview bots skip the host sign-in redirect so host links preview as themselves
- [x] Phase 1: screens moved onto `ui/` components and the team palette (Team A slot 1, Team B slot 2 everywhere)
- [x] Phase 2: TV stage (lobby with QR, flip board, phase cards, Fast Money, podium) and phone controller (join with code tiles, big buzzer, every state)
- [x] Phase 3 (part): new host sidebar, games home (`/host`: Survey Says card, rooms as cards, coming soon), Survey Says setup screen (`/host/games/survey-says`), packs list and settings restyled; sidebar says "Packs" (profile card, section sub-nav)
- [x] Phase 3: host console (split into `src/features/host-console/`, sticky action bar, tappable answer rows) and pack editor (`src/features/packs/`)
- [x] Phase 4 (part): new home page (illustrated TV + phones hero, join-code box, games deck, how it works, FAQ), PartyDeck logo and site name
- [x] Phase 4 (part): split-screen auth pages (illustration left, form right)
- [x] Phase 4: how-to-play on the new public layout; "Family Feud" copy renamed to Survey Says
- [x] `/how-to-play` is the platform overview (three screens, a night step by step, what you need, host tips); each game's rules open in a modal from its card or its setup screen (`#rules-<game id>` opens it from a link). A new game adds its rules in `features/how-to-play/game-rules*.ts(x)`
- [x] Phase 5 (part): contrast audit of every token pair in both palettes, light and dark (brand shades adjusted to pass AA); reduced-motion hydration fixes; Midnight & Mint is the default look
- [x] Phase 5: axe and Lighthouse runs (2026-12-15). Lighthouse (mobile) on the public pages: accessibility 100, SEO 100 (auth pages are noindex on purpose). axe (WCAG 2.1 AA + best practice) on every host page, the pack builders, the Quiz Race console, TV board and phone join: no violations after the fixes (a `<main>` landmark and labelled navs in the host shell, a name for the Packs game picker, full-strength text on coloured cards, light-mode `strike` darkened to #c8281e for 4.6:1 on its tint). Clerk's prebuilt UI bundle is no longer loaded (`prefetchUI={false}`): page weight 837 → 571 KB
- [x] Performance: Clerk and Convex now load only under `src/app/(app)/`, so the public pages skip them (2026-12-19): the home page's JavaScript went from 309 to 205 KB gzipped, how-to-play's from 321 to 247 KB. Still to do: a Lighthouse run and a test on a real mid-range phone
- [ ] Real-party playtest (Olatilewa's tester, after this ships)

## M3. Platform layer
Working plan and what each step shipped: [m3-plan.md](m3-plan.md).
- [x] `events` table; a room belongs to an event (step 6)
- [x] Generic `participants`: team seats or players, per game (step 3)
- [x] Any number of teams: Quiz Race's team mode takes 2–8 teams. Survey Says stays two teams by its rules; solo play waits for a game that needs it
- [x] One join flow: QR / room code → name → current game's controller (steps 3–4)
- [x] Shared shells: host console, player controller, display stage (step 4)
- [x] Game registry + typed plugin contract (`src/games/<id>`; Convex dispatches through the registry, no `convex/games/<id>` needed) (step 2)
- [x] Move Family Feud into `src/games/survey-says` as the first plugin (steps 1–2)
- [x] Shared primitives: deadline timer, scoring/leaderboard, packs with `gameId` (step 5)
- [x] Packs page for every game: one Packs page with a game filter; New/Import/AI helper act on the game picked in "Make a pack for". "New pack" opens an unsaved builder (`/host/packs/new?game=<id>`) and only creates the pack on Create; a new pack's save bar has Save draft (creates it with issues and all) and Create pack (once it can be played); every builder asks before you leave, by link or the Back button (Keep editing / Leave)
- [x] Stub second game proves no Feud code is copied: Quick Poll, dev only (step 7)
- [x] Drop `teamSessions` (2026-12-19: empty in production; the 2 dev rows were from finished rooms)

## M4. Release 1 games
### Kahoot-style Quiz Race
- [x] Shared quiz engine + question-pack format (reused by Live Trivia): `src/games/quiz/` (pack format, validation, import fixes, speed and streak scoring)
- [x] Projected question/options, colour/shape answer buttons on phones (options use team slots 1–4, so each has a shape as well as a colour)
- [x] Speed-based points, streaks, standings between questions and a podium at the end
- [x] Starter packs (Party Quiz: General, Party Quiz: Naija Mix); engine tests, a Convex test and the hidden-data test
- [x] Quiz packs in the Packs page with an editor, import and the AI helper: one Packs page for every game (filter by game; "Make a pack for" picks the game), each game's builder and AI prompt reached through `packToolsFor` in the client registry
- [x] Host sidebar: Home, Games (`/host/games`), My Rooms (`/host/rooms`, paged), Packs, Settings; "See all" on the home page's Games and Your rooms
- [x] Kahoot-style play: multiple choice (2–4) or true/false, one or more right answers, per-question time and points (standard, double, none); the TV shows an answer counter, then a results bar chart, then the scoreboard; phones show shape-only answer buttons; the host can skip the clock and gets an end-of-game report (score and accuracy per player, right % per question, CSV download)
- [x] Host options: Classic or Team mode (2–8 teams, dealt evenly, a team scores its players' average), shuffle questions, friendly nicknames, 2-Step Join (tap the TV's shape pattern); a dice button for a random name on the join screen
- [x] Pictures: pack cover, question picture and picture answers, uploaded straight to Cloudinary with a signature from `media.signUpload` (behind `convex/model/images.ts`), stored as image IDs and resized per screen. Env (Convex, dev and prod): `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`; a signed upload preset `partydeck_quiz` in the Cloudinary console (folder `partydeck/quiz`, overwrite off)
- [x] Delete unused pictures from Cloudinary: every signed upload is recorded under an ID the server picks, and an hourly job (`media.collect`) deletes any picture no pack or recent room mentions after a 2-day grace (removed questions, deleted packs, unsaved uploads, deleted accounts). Uploads are capped at 120 per host per hour
### Heads Up & Charades (shipped as Guess the Word)
- [x] One engine, two modes (Describe / Charades): `src/games/guess-the-word/`. Named Guess the Word because "Heads Up" belongs to someone else
- [x] Private prompt to the active player's phone only (not the TV, host or guessers; the turn's words show once the clock stops); timer; got it / pass with a per-turn pass limit (0, 1, 3 or none); a double tap can't score twice
- [x] Team rotation and scoring: 2–4 teams dealt evenly, every team plays once a round, the clue giver rotates through each team; the host can hand a turn on, skip it, stop the clock or flip a word in the review
- [x] Word packs in the Packs page (one word per line, import, AI helper); starter packs (Party Words: Everyday, Party Words: Naija Mix); engine tests, a Convex test and the hidden-data test
### Never Have I Ever
- [ ] Statement packs (family-friendly / adult categories)
- [ ] "I have / I haven't" responses, projected tallies, optional lives
- [ ] Engine tests
### Pictionary
- [ ] Prototype stroke batching on Convex first (risk R2)
- [ ] Drawing canvas on the drawer's phone; live drawing on the display
- [ ] Guess submission with auto/host-confirmed matching; timer; turn rotation; scoring
- [ ] Word packs; engine tests
### All Release 1 games
- [ ] Hidden-data test per game (display/player views)
- [ ] End-to-end rehearsal on phones + TV

## M5. Game library and lobby
- [x] Catalogue page (description, player counts, formats): public `/games` with each game's format, typical length, what the phones do and what the host needs (`features/games/catalog.ts`), its rules and "Host it"; linked from the site nav, the home page's games section, the footer and how-to-play, and in the sitemap
- [x] Choose game → choose/preview pack → configure → start: every live game is on the host home; "Preview" on each setup screen shows the chosen pack's first questions or words (`packs.get`, laid out per game by `PackTools.Preview`)
- [x] Pack manager for every game type (create, duplicate, import/export): one Packs page for all three live games; builders download a pack as JSON and the Packs page imports it (or an AI reply) back

## M6. Event Mode
Shipped: one join code per event (`/host/events`), guests who join once and
follow each game, an event TV (`/display/event/<id>`) with welcome, game,
break and results screens, and a leaderboard from finished games' places
(3/2/1 points; `GamePlugin.placings`).
- [x] Event setup: name, one join code, games added from the event console
- [x] Persistent guest identity across games in an event (`eventGuests`, one token)
- [x] Display transitions: welcome/QR, game, break, results
- [x] Event leaderboard; games without `placings` simply don't score
- [x] Host controls: what the TV shows, put any earlier game back up, remove a guest, end and reopen the event
- [ ] Event branding beyond the host's look (cover image, colours per event)
- [x] Planned, reorderable lineup: games are set up and added first, then Start event and Next game run them in order (with "play next")
- [ ] Scoring off / custom points per event
- [ ] End-of-event summary page to share afterwards

## M7. Pilots
- [ ] Recruit pilot hosts (MCs, wedding/birthday planners, a corporate organiser)
- [ ] Add basic analytics for the metrics in the direction doc (section 10)
- [ ] Run pilot events and collect feedback
- [ ] Reorder Releases 2–5 from feedback

## Admin dashboard (planned)
Plan: [admin-plan.md](admin-plan.md). Phases 1 and 2 done; Phase 3 during M7 pilots.
- [x] Phase 1: start recording what the dashboard needs (room `startedAt`/`endedAt`/`packId`, `by_updated` index, sharded daily `metrics` counters for accounts, guests, join-page opens and rooms created/started/finished per game; presence kind was already derivable)
- [x] Phase 2: `requireAdmin` (env `PARTYDECK_ADMIN_CLERK_IDS` on Convex and Vercel), the hidden admin page (secret `PARTYDECK_ADMIN_PATH`, 404 for everyone else and at `/admin`, sign in again after 12 hours, visit log) with Now, Growth and Games panels
- [ ] Phase 3: nightly `dailyStats` + backfill, trend charts, Health panel with free-tier warnings
- [ ] Phase 4: Money panel, with billing

## M8. Releases 2–5
- [ ] Release 2: Live Trivia, Most Likely To, Would You Rather?, How Well Do You Know the Couple?, Name Place Animal Thing, Forbidden Words, Finish the Lyrics, Finish the Proverb
- [ ] Release 3: Mafia / Werewolf, The Imposter, Two Truths and a Lie, Bluff / Fake Answer, Caption This, Hot Seat, Who Said It?, Emoji Decode
- [ ] Release 4: Reaction Battle, Hot Potato, Higher or Lower, Price Guessing, Odd One Out, Scale Guess, Word Reveal / Hangman
- [ ] Release 5: Spin the Wheel, Truth or Dare, Talent / Dance-off Voting, Party Bingo, Scavenger Hunt, Baby Photo Guess, Guess the Song

## Playbook alignment
Gaps between the existing code and the playbook (`AGENTS.md`, `CODEBASE.md`, `stacks/`). Fix each one when its code is next touched, in its own commit. Don't sweep unrelated code.
- [x] Folder layout: new code goes in `src/features/<domain>/` and `src/games/<game-id>/`; `src/shared/*` moved to `src/games/survey-says/` and `src/platform/` (M3 step 1)
- [x] UI primitives into `src/components/ui/`: `confirm-dialog.tsx`, `select.tsx`, and `state-panels.tsx` (`SkeletonGrid`, `ErrorPanel`; empty is `empty-state.tsx`), with `app/error.tsx`, `global-error.tsx` and `not-found.tsx` built on them
- [x] Forms: auth screens and account settings on react-hook-form + zod (`useZodForm` in `src/features/forms/`, schemas in `features/auth/schemas/` and `features/account/schemas/`). Pack builders stay on their draft model on purpose: they already validate through each game's pack schema (zod) with a live issue list, drafts and the leave guard. One-field in-game inputs (answers, join codes) stay plain
- [ ] Tests: `node --test` → Vitest (`*.test.ts` next to the code); CI keeps running them
- [ ] Scripts: add `format`; keep `type-check` (done), `dev`, `build`, `start`, `lint`, `test`
- [x] ~~`output: "standalone"`~~ not needed: hosting is Vercel
- [x] ~~Docker image~~ not needed: hosting is Vercel
- [x] Remove `console.*` from app code (none left; `server/` was removed with the Socket.IO server)
- [x] Env: validated at startup (`next.config.ts` → `src/config/env-schema.ts`), read only through `src/config/`; Convex keys declared in `convex/convex.config.ts`
- [ ] JSDoc one-liner on every exported function, constant and schema field in new code
- [x] Brand kit: brand fonts via `next/font`, `::selection`, focus ring, themed scrollbars, form `accent-color` (personalization §8)
- [x] Dev-only `/dev/components` gallery gated by `showDevRoutes` (personalization §9); it links `/fixtures`, which shares its theme switcher
- [x] `README.md` env table and setup that match `.env.example`; a function list for Convex ([convex-functions.md](convex-functions.md), the playbook's `ENDPOINTS.md` equivalent)
- [ ] Git: branches `olatilewa/dev`, `feat/<topic>`, `fix/<topic>` through PRs; commit scopes as plain topics (`feat(convex): …`)

## Later (only with evidence from pilots)
- [ ] Test pay-per-event and host subscription pricing
- [ ] Payments
- [ ] Corporate packages
- [ ] Content marketplace
- [ ] Choose public game names and the platform name (D4)
