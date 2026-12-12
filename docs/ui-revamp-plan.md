# UI revamp plan

Status: **plan, not started.** Written 2026-12-12, before the production
launch. Nothing here is built yet; tick items off in [TODO.md](TODO.md).

The goal: make the platform look and feel like one polished party-game
product, not a Family Feud clone with a dashboard bolted on, before real
hosts see it. It must also scale to the 35 planned games without a
redesign per game.

---

> **Rule (decided 2026-12-12): these platforms are context only.** We don't
> copy or imitate any of them: not their art, characters, colours, fonts,
> layouts, wording, sounds, logos or signature mechanics. The table records
> general ideas that are common across the genre. Every screen we ship is
> designed from scratch for our own "game night" direction (§4).

## 1. What we studied

We looked at the platforms people compare us to, to understand the genre.
The right-hand column is the general idea we take away, in our own words,
not a feature to clone.

| Platform | What they do well | General idea for us |
|---|---|---|
| **Kahoot!** | Phones become big answer buttons; every answer has a **colour and a shape**, so colour-blind players can still play. One bold brand colour, few others. Lobby, questions and leaderboards can carry the host's logo and images. | Colour **+** shape for every team and answer. A strict palette. Event branding slots in the lobby and podium (already in the platform plan). |
| **Blooket** | Every player picks a character (a "Blook") in the lobby, so joining feels personal. The lobby has full-screen and music buttons and three ways in: code, QR and link. The host's screen shows the live leaderboard. | Player avatars chosen while joining. A lobby with full-screen and music toggles. Code, QR and link always shown together. |
| **Gimkit** | Between questions, players spend in-game money in a shop. The host can turn off "mean" power-ups. Host controls sit in one corner panel. | Later games: host-level "keep it friendly" switches. One fixed place for host controls. |
| **Wayground (Quizizz)** | Each player gets a reaction and a meme after every answer. Power-ups, streaks and avatars. Teachers can hide real names on the leaderboard. | A reaction moment after every answer on the phone. An option to hide names on the TV. |
| **Baamboozle** | Built for one shared screen with 2 to 8 teams. It works with no phones at all. | A team-first layout that also works with only the host's device. |
| **Jackbox** | Joining needs only a room code on a web page, with no app. Each phone screen asks for **one thing at a time**. Shared information goes on the TV and private information on the phone. Designed for "my aunt" (the least experienced player). Every game has its own personality, and a narrator keeps things moving. Never time out slow players. | Our core rules: one task per phone screen, the TV pulls the room along, design for the least confident guest, and give each game its own identity inside a shared frame. |
| **AhaSlides / Mentimeter** | Two screens: phones in the crowd, and a big display showing the question, timer, live leaderboard and answer reveal. For big rooms they say to put a QR code on screen ("everyone needs a way to join in under a minute") and to show it while people arrive. | Keep the QR code and room code on the TV from the moment the room opens. Show only the top few on the TV leaderboard; everyone sees their own place on their phone. |

The wider 2026 trend fits us well: bold, playful display type, saturated
colour, and illustrated, game-like surfaces. Underneath, the controls stay
plain and familiar so they're still easy to use.

Sources: [Kahoot brand guide (2019)](https://kahoot.com/files/2017/08/Kahoot-BrandGuide-July2019.pdf),
[Blooket: hosting](https://help.blooket.com/hc/en-us/articles/15984215236503),
[Gimkit host guide](https://growthscribe.com/gimkit-host),
[Quizizz becomes Wayground](https://thejournal.com/articles/2025/06/24/quizizz-rebrands-as-wayground-announces-new-ai-features.aspx),
[Baamboozle 101](https://blog.baamboozle.com/baamboozle-101),
[Jackbox design principles](https://builtin.com/media-gaming/jackbox-games-design-party-pack),
[Jackbox CCO interview](https://www.pocketgamer.com/the-jackbox-party-pack-12/interview-with-allard-laban-cco/),
[AhaSlides: large-audience quizzes](https://ahaslides.com/blog/how-to-run-live-quiz-large-audience/),
[Figma web design trends](https://www.figma.com/resource-library/web-design-trends/),
[daisyUI playful UI](https://trends.daisyui.com/playful-illustrated-ui/).

## 2. Where we are now

What works and should stay:
- The tactile buttons with an edge shadow underneath, the flip tiles, the
  toasts and the loader. They already feel like a game.
- The TV board's dark stage with big type, and the team colours on phones.
- Server-side hiding of secret information, QR joining, and the live clock.

What holds us back:
1. **It is dressed as one TV show.** The royal blue and gold board and the
   "Your Family Feud" copy borrow the look of a show we don't own. The
   platform plan already says Feud must get a generic public name (such as
   "Survey Says") before launch, and its look should go with that name.
2. **No platform identity.** There is no name, logo or wordmark for the
   platform, only "Family Feud" in the top bar. 34 more games need a home
   that isn't one game's brand.
3. **One font does everything.** Fredoka is used for display, body, labels
   and numbers. Headings have no contrast with body text, and long text is
   tiring to read.
4. **Four visual languages.** Auth cards, the host sidebar dashboard, phone
   cards and the TV stage each style things their own way. Their panels,
   pills and buttons don't match, and colours are often hard-coded in
   components instead of coming from tokens.
5. **The host side looks like a SaaS admin panel** (sidebar and white
   panels). Hosts are at a party, often on their phone. It should feel like
   the backstage of a show.
6. **The TV wasn't designed for viewing across a room.** There is no shared
   rule for minimum text size, safe margins or how many rows a leaderboard
   shows.
7. **Teams are hard-wired to two colours.** The platform needs up to 8
   teams and many individual players, each with an avatar.
8. **Sound and celebration are one-offs.** There is confetti on the result
   screen, but no shared library of sound cues or "big moment" effects.

## 3. Decisions

Decided 2026-12-12. The names are **working names**: we may still workshop
them, so every brand value lives in tokens and one site config, and a rename
is a small change. Domain, handle and trademark checks are still to do.

| # | Decision | Detail |
|---|---|---|
| U1 | **Platform name: PartyDeck** | Descriptive (a deck of party games) and distinct. The "deck" also gives the visual idea: games as cards you deal. Corporate events are covered by the tagline, e.g. "games for every gathering". |
| U2 | **Feud's public name: Survey Says** | Its board and copy drop the TV show's look and name. "Family Feud" stays only as an internal working name. |
| U3 | **Light and dark mode, everywhere** | Every surface (TV, phone, host, public site) is built for both. The default follows the device's setting, and there's a toggle that's remembered. Each mode gets its own contrast checks. |
| U4 | **Avatars, no mascot** | Avatars built from shapes, colours and emoji: cheap, inclusive and ours. Reconsider a mascot after pilots. |
| U5 | **Lobby music off by default** | The host switches it on from the lobby. |
| U6 | **The host picks the look; each device picks light or dark** | Defaults: Baloo 2 headings, Nunito text, Midnight & Mint (the default since 2026-12-12; it was Felt & Coral). In Display settings (account page) the host picks a heading font (Bricolage Grotesque, Baloo 2, Lilita One), a text font (DM Sans, Nunito) and a palette (Midnight & Mint, Felt & Coral). It is saved on their account and applies to the whole game: their pages, the TV and guests' phones. Light/dark follows each device's setting, and a toggle on every screen (in-game too) overrides it on that device only. |

## 4. Design direction: "Game night"

One idea drives every choice (playbook: personalization §1). PartyDeck is
**a deck of games dealt onto a game-night table**: each game is a card you
deal, and the room is the table. Think chunky game pieces, cards flipping,
chips stacking, a scoreboard lighting up. It is tactile, warm and a little loud,
never corporate.

- **Pieces, not panels.** Buttons, cards and team chips look like physical
  pieces: thick, rounded, with a solid edge shadow (we already do this; we
  make it the rule). Pressing a button pushes it down.
- **Every game has its own colour inside one frame.** The platform frame
  (top bar, lobby, podium, controls) stays the same. Each game brings an
  accent colour, an icon and a short tagline. That's how Jackbox keeps 30+
  games feeling distinct but related.
- **The TV is the show; phones are the controllers; the host is backstage.**
  Each surface has its own rules (§5) built from the same tokens.
- **Big moments are earned.** Reveals, a team taking the lead, the final
  podium: these get motion and sound. Everything else stays calm and fast.

## 5. Surface rules

### Stage (TV / projector)
- Readable at about 4 m (13 ft) in both modes (dark suits dim rooms, light suits bright venues and projectors in daylight): body text at least
  **3.5vh**, headings 7vh or more, the room code 10vh or more. Keep content
  inside a **5% safe area** (TVs crop the edges).
- The lobby always shows the **room code, QR code and join URL** together,
  plus who has joined (avatars appearing with a pop), full-screen and
  music toggles (music off by default), and the event's title and logo when set.
- Leaderboards show the **top 5 at most**; players see their own rank on
  their phone.
- One focal point per moment: the question, the reveal or the leaderboard,
  never all three at once.
- A transition between every game phase (like a TV show cutting between
  segments), with the team's colour and shape carrying through.
- A "names hidden" option (Wayground) for corporate events.

### Controller (phone)
- **One task per screen.** No scrolling during play, and the main action
  sits in the thumb zone.
- The team's colour fills the screen, with its **shape** as a backup cue.
- Tap targets of at least 56 px. Vibration on buzz and on results.
- After every answer there is a reaction moment ("Nailed it!", "So close")
  before the next state.
- Joining is code, then name, then avatar, then in. No account, and it works
  on cheap Android phones over slow Wi-Fi.
- Private information only ever appears here (this already holds).

### Console (host)
- "Backstage" look: dark-on-light, compact, calm. The biggest button is
  always **the next step of the show** ("Reveal", "Next round").
- It has to work well on a phone held in one hand. Many hosts run the game
  from their phone while the TV shows the board.
- One fixed area for game controls (Gimkit lesson), with undo always in
  reach. Keyboard shortcuts on desktop.
- A planning area (packs, library, account) replaces the admin sidebar:
  a top bar with a game shelf, and cards for packs and recent rooms.

### Public site (home, how to play, auth)
- This gets the full crafted layer (personalization §1 to §8): a hero that
  shows the TV and a phone playing together, the game library as a shelf of
  game cards, and auth screens in the same card style.

## 6. The design system

All of it is tokens in `globals.css` plus components in `src/components/ui/`,
shown on the dev components page (personalization §9: rename `/fixtures` to
`/dev/components` and grow it).

**Type.** Two faces: a chunky display face for headings, numbers and the TV,
and a calm text face for everything you read. Candidates to compare side by
side in Phase 1, all free (SIL Open Font License) through `next/font`:
- Display: Bricolage Grotesque, Baloo 2, Lilita One.
- Text: Nunito, DM Sans.

Use tabular numbers for scores and timers. Fluid sizes with `clamp()`, plus
a separate TV scale in `vh`.

**Colour.** Every colour token has a light-mode and a dark-mode value
(`light-dark()` or a `[data-theme]` switch); components only ever use the
tokens, so both modes come for free.
- Wipe Tailwind's default palette so only our tokens exist.
- Neutrals: ink, stage navy or plum for dark surfaces, paper, line.
- One **brand** colour and one **accent** colour, which arrive with the name
  (PartyDeck's colours, U1).
- A **team palette of 8**. Each team has a fill, an edge, a tint and a
  contrast-safe text colour, and is paired with a **shape**
  (circle, triangle, square, diamond, star, hexagon, heart, bolt). Checked
  for common colour-blindness.
- Success, warning and danger, each with a `-strong` text variant and its
  contrast ratio noted.

**Shape and depth.** One radius scale (control, card, sheet). One "piece"
elevation: a solid edge plus a soft drop shadow. The pressed state moves the
piece down by its edge height.

**Motion.** Tokens for "pop" (spring), "flip" (the tiles), "slide" (phase
changes) and "count" (score roll-ups). Animate only transform and opacity.
A reduced-motion version of every effect.

**Sound.** A small cue library: join, buzz, correct, wrong, reveal, lead
change, timer tick, finale. One volume and mute control, on the TV only by
default. It respects the browser's autoplay rules (we already unlock audio
on the first tap).

**Components** (each on the dev page in every state):
- Already have: button, toast, loader, password input.
- To build:
  - **Inputs and overlays:** field, select, dialog.
  - **Identity:** chip, team badge, avatar and avatar picker.
  - **Joining:** room-code display, QR card.
  - **Scoring:** timer ring, score counter, leaderboard row, podium.
  - **Play:** reveal tile, buzzer.
  - **Frame and content:** game card, empty state, phase transition,
    celebration (confetti, flash).

## 7. Phases

Each phase ends with the build, lint and tests green. Each also gets a
check on a real TV and a cheap Android phone before it counts as done.

**Phase 0: decisions (done, see §3)** and a one-page creative plan
([creative-plan.md](creative-plan.md), per the playbook), with a mood board of the
picked fonts and colours.

**Phase 1: foundations.**
- Tokens: type, colour, team palette with shapes, radius, elevation, motion
  and sound.
- Fonts.
- The `ui/` components listed above.
- `/dev/components`.

No screen redesigns yet. Existing screens move onto the tokens, so hard-coded
colours disappear.

**Phase 2: stage and controller.** This is where guests notice.
- The lobby: code, QR, link, avatars, toggles, branding.
- The Survey Says board and copy (U2), with nothing left from the TV show.
- Phase transitions, the reveal moment, the leaderboard and podium.
- The phone join flow with the avatar picker, the buzzer and reaction
  screens.
- The sound kit.

**Phase 3: host console and planning area.**
- The console rebuilt around "the next step of the show", working one-handed
  on a phone.
- Packs, the pack editor and account in the new card style.
- The admin sidebar replaced with the top bar and game shelf.

**Phase 4: public site and brand.**
- The PartyDeck logo, wordmark and colours (U1).
- The home page with the game shelf.
- How to play, auth screens, the social share image and favicon.

**Phase 5: polish and audit.**
- Motion and sound tuning.
- axe accessibility checks on the main pages.
- Contrast and colour-blindness checks.
- Reduced motion.
- Lighthouse on phones.
- A real party playtest with non-gamers ("the aunt test", Jackbox).

The shared shells (console frame, controller frame, display stage frame) are
also milestone M3 in the platform plan. Building them in Phases 2 and 3 means
the next game (Quiz Race) starts on the new look for free.

## 8. Guardrails

- **Original work only.** No platform or TV show is copied or imitated:
  not characters, art, colours, fonts, layouts, wording, sounds, logos or
  signature mechanics. Only genre-wide ideas (one task per phone screen,
  colour plus shape, a QR code in the lobby) shape our own designs. If a
  screen starts to resemble a specific product, redesign it.
- **Accessible by default.** Colour is never the only cue. Contrast is
  checked for every text colour. Focus rings show on dark and light. Reduced
  motion and forced-colours modes are handled. Captions or text for every
  sound cue.
- **Fast on cheap phones.** Phone screens stay light: no heavy libraries
  on the controller, self-hosted fonts subset to what we use.
- **Every message stays a toast** (decided 2026-12-12). Loading states use
  the loader.
- **Docs move with the code.** AGENTS.md (toasts, loader, tokens),
  the creative plan and the dev page are updated in the same change as the
  thing they describe.

## 9. Open questions

1. Domain, handle and trademark checks for PartyDeck (and Survey Says)
   before anything is registered or launched.
