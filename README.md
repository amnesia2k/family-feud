# PartyDeck

Party games for in-person game nights. The live game is **Survey Says**, a host-led survey showdown. A moderator runs the game from a phone. Each of two teams uses one phone as a buzzer, and a laptop on a projector shows the public board.

- **Moderator:** `/host` on a phone. Create a room, judge answers, and run Fast Money.
- **Teams:** scan the QR code on the board, or open `/join` and type the code.
- **Board:** `/display/<room>` on the laptop. It is a read-only link; use fullscreen and enable sound.
- **Question editor:** `/host/packs`. Write packs on a phone, preview boards, and import or export JSON.

## Stack

Next.js 16 serves the pages. [Convex](https://convex.dev) is the backend: game state, server functions, realtime updates and timers. Hosts sign in with Clerk; guests never get accounts.

| Path | What it is |
| --- | --- |
| `src/games/survey-says/engine.ts` | Pure rules engine: `(state, actor, command, now) → state \| rejection` |
| `src/games/survey-says/rules.ts` | Every rule constant and ruling flag (see `docs/rules-decisions.md`) |
| `src/games/survey-says/views.ts` | Role-specific snapshots. Public views never include hidden answers or future questions. |
| `src/games/survey-says/pack.ts` | Pack schema, ranking, validation, answer matching |
| `src/platform/game-plugin.ts` | The contract every game implements; `src/games/registry.ts` and `client-registry.tsx` list the games |
| `src/platform/shells/` | Host console, TV board and phone frames; each game draws its screens (`src/games/<id>/screens/`) inside them |
| `convex/rooms.ts` | Room creation for any game, host commands (dedupe → engine → save), host and board views, deadline timers |
| `convex/participants.ts` | One join flow: team seats or players, phone tokens (stored hashed), phone commands and views |
| `convex/packs.ts`, `convex/users.ts` | A host's packs per game; host accounts kept in sync with Clerk (`convex/http.ts`) |
| `src/games/quick-poll/` | A dev-only test game that proves the platform runs a second game |
| `src/features/game/` | React hooks over the Convex queries and mutations |

## Local setup

Requires **Node 22.18+** (the engine tests run TypeScript directly) and **bun**.

```sh
bun install
bunx convex dev      # second terminal: pushes convex/ to your dev deployment and writes .env.local
bunx clerk@latest env pull   # Clerk dev keys into .env.local
bun run dev          # http://localhost:3000 (phones use your LAN IP; the QR code does this for you)
bun run test         # rules engine and packs (node --test), Convex functions (Vitest)
bun run type-check && bun run lint
```

Open `/fixtures` in development to review every board, Fast Money, and team-phone state at 1920×1080, 1280×720, and 320/375/430 px phone widths. The fixtures are produced by the real rules engine, and the page returns 404 in production.

Phones must be on the same network as the laptop running the dev server. When the board is opened at `localhost`, the QR code swaps in the machine's LAN address automatically. Set `PUBLIC_URL` to override this (for example, behind a proxy).

## Environment

Every key, where it's set and what reads it. `.env.example` has the same list
with comments. The Next.js keys are checked when `dev`, `build` or `start`
boots (`src/config/env-schema.ts`, called from `next.config.ts`): a missing or
mistyped key stops the app with a list of what's wrong. The Convex keys are
declared in `convex/convex.config.ts`, so a deploy fails if a required one is
missing. App code reads env only through `src/config/` (Next.js) or the typed
`env` from `convex/_generated/server` (Convex).

| Key | Set in | Read by | When | Required |
|---|---|---|---|---|
| `NEXT_PUBLIC_CONVEX_URL` | `.env.local` (written by `bunx convex dev`); on Vercel, set by `convex deploy` | Browser Convex client | build (inlined) | yes |
| `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_SITE_URL` | `.env.local` (written by the Convex CLI) | Convex CLI only | — | dev only |
| `CONVEX_DEPLOY_KEY` | Vercel | `convex deploy` in the build | build | prod |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `.env.local` (`bunx clerk@latest env pull`), Vercel | `ClerkProvider` | build (inlined) | yes (`pk_…`) |
| `CLERK_SECRET_KEY` | `.env.local`, Vercel | `proxy.ts`, Clerk server helpers | runtime | yes (`sk_…`) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `…_SIGN_UP_URL`, `…_SIGN_IN_FALLBACK_REDIRECT_URL`, `…_SIGN_UP_FALLBACK_REDIRECT_URL` | `.env.local`, Vercel | Clerk redirects | build | values in `.env.example` |
| `CLERK_DISABLE_AUTO_PROXY` | Vercel | `@clerk/nextjs` | build + runtime | prod: `1` |
| `PUBLIC_URL` | Vercel; locally only for tunnels | QR codes and join links (`src/lib/public-url.ts`) | runtime | no (dev uses the laptop's Wi-Fi address) |
| `SITE_URL` | Vercel | Canonical links, sitemap, share images (`src/lib/site.ts`) | build | no (falls back to `PUBLIC_URL`) |
| `SHOW_DEV_ROUTES` | Preview deploys only | Serves `/dev` and `/fixtures` on a production build | build + runtime | no (`1` or unset) |
| `PARTYDECK_ADMIN_PATH` | `.env.local`, Vercel | `proxy.ts`: the admin dashboard's secret address | runtime | no (unset turns the dashboard off; `/` + 16–64 of `a-z0-9-`) |
| `PARTYDECK_ADMIN_CLERK_IDS` | `.env.local`, Vercel **and** Convex | `proxy.ts` (who sees the page), `convex/model/auth.ts` `requireAdmin` (who gets data) | runtime | no (comma-separated `user_…`; set the same list in both) |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex (`bunx convex env set`) | `convex/auth.config.ts` | deploy | yes |
| `CLERK_WEBHOOK_SECRET` | Convex | `convex/http.ts` (Clerk webhook) | runtime | yes |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Convex | `convex/model/cloudinary.ts` (uploads, URLs, clean-up) | runtime | no (pictures say "not set up" without them) |
| `PARTYDECK_DEV_GAMES` | Convex **dev only** | `convex/rooms.ts` (dev-only test games) | runtime | no (`1` or unset; never on prod) |

The Convex functions (the backend's "endpoints") are listed in
[docs/convex-functions.md](docs/convex-functions.md).

## Playing on phones during development

**Same Wi-Fi (simplest):** run `bun run dev`, then open the board on the laptop at `http://localhost:3000`. The QR code points at the laptop's Wi-Fi address (for example `http://192.168.1.12:3000`), so phones on the same network can scan and play. Windows must allow Node.js through the firewall. Guest or venue Wi-Fi often blocks devices from reaching each other; use a tunnel there.

**Tunnel (different networks, or Wi-Fi that isolates devices):**

```sh
ngrok http 3000                                  # or
cloudflared tunnel --url http://localhost:3000   # no account needed
```

Open the moderator page and the board **through the tunnel URL**. The QR code then points at the tunnel too. Free ngrok shows a one-time "Visit site" warning on each phone. Tunnel domains are already allowed in `next.config.ts`.

## Deploying

Production is Vercel + Convex + Clerk at https://party-game.edumatrix.xyz. Every setup step, with dashboard links, is in [docs/production-setup.md](docs/production-setup.md). Vercel is connected to this GitHub repo: merging to `master` deploys. The build (`vercel.json`) runs `bunx convex deploy --cmd 'bun run build'`, which pushes the Convex functions to the prod deployment and sets `NEXT_PUBLIC_CONVEX_URL` for the Next.js build.

| Where | Key | Notes |
|---|---|---|
| Vercel (Production) | `CONVEX_DEPLOY_KEY` | Convex prod deploy key (sensitive) |
| Vercel (Production) | `CLERK_SECRET_KEY` | `sk_live_…` (sensitive) |
| Vercel (Production) | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_live_…` |
| Vercel (Production) | `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `…_SIGN_UP_URL`, `…_FALLBACK_REDIRECT_URL` (×2) | same values as `.env.example` |
| Vercel (Production) | `SITE_URL`, `PUBLIC_URL` | `https://party-game.edumatrix.xyz` |
| Vercel (Production) | `CLERK_DISABLE_AUTO_PROXY` | `1`: Clerk loads from its own domain, not `/__clerk` on ours (see docs/production-setup.md) |
| Convex prod | `CLERK_JWT_ISSUER_DOMAIN` | `https://clerk.party-game.edumatrix.xyz` |
| Convex prod | `CLERK_WEBHOOK_SECRET` | signing secret of the Clerk prod webhook to `https://silent-fly-992.convex.site/clerk-users-webhook` |
| Convex prod | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | the Cloudinary account's API keys (secret is sensitive); the signed upload preset `partydeck_quiz` must exist |

Production Clerk keys only work on the production domain; keep using the dev keys locally.

## How to host a game

1. Sign in, open `/host` on your phone, pick a pack and optionally set a Fast Money prize.
2. Copy the board link and open it on the laptop. Press **Fullscreen** and **Enable sound**.
3. Each team scans the QR code with one phone and types its team name. The first two teams to join get the two slots. Rename a team in *Moderator tools* if needed. Start when both show as connected.
3a. **Game rules:** when creating a room, pick **TV Classic** (default: 4 rounds 1×, 1×, 2×, 3×, game ends at 300) or **Party (5 players)** (5 rounds 1×, 1×, 2×, 2×, 3×, play on allowed), or tap **Customize** to change rounds and multipliers, the target, play on, down-the-line face-offs, steal points, the Sudden Death multiplier, Fast Money clocks and target, and the answer clock. Your last choice is remembered on that phone. The rules can still be changed in the lobby, and lock when the game starts.
4. Each round: read the question aloud, tap **Show question on TV**, then **Open buzzers**, and judge whoever buzzed first. Tap the matching answer or **Not on the board**. Then record play or pass, and reveal answers or add strikes. After three strikes, judge the single steal. Use the **Answer clock** card (5–30 s) to put a countdown on the TV. Start and Reset are yours, and it stops by itself when you rule.
5. After an award, show the remaining answers if you like and advance. By default, first to 300 goes to Fast Money, and if nobody reaches it after four rounds, Sudden Death begins. With **play on** allowed (the Party preset), reaching the target gives you **End main game** or **Play on**; then the leader after the last round wins, and a tie at the top goes to Sudden Death.
6. **Fast Money:** enter two players and confirm player 2 is out of earshot. Read question 1, start the clock, and type or tap each answer (**Pass** skips; skipped questions come back around). Then score the answers, lock them, and reveal them one by one. Hide player 1's answers, bring player 2 back, and repeat. Use **Duplicate!** when player 2 repeats an answer.

### Reconnect procedure

- **Any device refreshes or drops:** it reconnects to the same room and receives the current phase, scores, buzzer state, and timer automatically.
- **A team phone is lost:** in *Moderator tools*, tap **Release** for that team. The old phone is signed out immediately. Any phone can then scan the QR code and claim the slot.
- **The buzzer phone misbehaves:** in a face-off, use *Phone trouble? Give the buzz manually*.
- **The moderator phone dies:** sign in on another device; the game is under *Your rooms* on `/host`.
- **Timers:** the answer clock and Fast Money end on the server at their deadline, so nothing is lost if every screen drops at once.
- **Scoring mistake:** *Moderator tools* → *Score correction*.

## Pack format

Packs are JSON. Export any pack from the editor to get a template.

```jsonc
{
  "name": "Office Party",
  "description": "",
  "practice": false,          // true = counts were made up for rehearsal
  "main":        [ /* one question per round you plan to play (4 for TV Classic, 5 for Party), up to 10 */ ],
  "suddenDeath": [ /* at least 2 questions; No. 1 must be unique or designated */ ],
  "fastMoney":   [ /* exactly 5 questions */ ],
}
```

Each question:

```jsonc
{
  "id": "q1",
  "prompt": "Name something you bring to the beach.",
  "answers": [
    { "id": "a1", "label": "Towel", "points": 44, "aliases": ["beach towel"] },
    { "id": "a2", "label": "Sunscreen", "points": 27, "aliases": ["sunblock"] }
  ],
  "designatedTopId": "a1"     // only needed when the top count is tied
}
```

`points` is the raw count out of 100 people surveyed. Rank is derived from it, and ties keep list order. Validation rejects duplicate IDs, labels, or aliases within a question; totals over 100; non-integer or negative counts; and missing questions. Main boards hold at most 8 answers. A room freezes a copy of its pack when it is created.

## Rules that still need footage review

See `docs/rules-decisions.md`. The flags marked *PENDING FOOTAGE* are best guesses from the format description, and each is one line to change.
