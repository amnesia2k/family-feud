# Digital Party & Event Games Platform
## Product concept, game catalogue, naming ideas, implementation plan and roadmap

**Status:** Product direction and planning document  
**Current flagship:** Family Feud  
**Existing project:** `https://game.edumatrix.xyz`  
**Repository:** `https://github.com/amnesia2k/family-feud`

---

## 1. Product vision

Build a digital party and event entertainment platform that lets hosts run interactive games at weddings, birthdays, house parties, hangouts, school events, conferences and corporate team-building sessions.

The product should not become a collection of unrelated mini-apps. It should be one platform with a shared event experience and a growing library of games.

**The platform is the product. The games are the experiences inside it.**

Family Feud is the starting point and flagship game. Over time, an event host should be able to run several different games during one event without asking guests to scan a new QR code or join a new room every time.

### Initial target customers

Prioritise people who organise or host events repeatedly:

- MCs and professional event hosts
- Wedding and birthday planners
- Corporate event and team-building organisers
- Schools, student associations and social clubs
- Private hosts organising parties and gatherings

A smaller number of repeat professional hosts may provide a stronger early revenue opportunity than relying only on individual users who organise an occasional party.

### Product principles

1. **Join quickly:** Guests should join with a QR code or short room code.
2. **No guest account requirement:** Participants should not need to register or install an app to play.
3. **Host-controlled:** The host or moderator controls the game flow.
4. **Big-screen friendly:** A TV or projector should display the public game experience.
5. **Phone-native interactions:** Guests use their phones for answers, voting, buzzing, drawing and other game actions.
6. **Reusable infrastructure:** Games share the platform's room, participant, host and display infrastructure.
7. **Game-specific rules:** Do not force every game into Family Feud's team-and-buzzer structure.
8. **Event-ready:** A host should eventually be able to combine multiple games into one continuous event session.

---

## 2. Complete game catalogue

The platform currently has **35 games** in its catalogue, grouped into five releases. Family Feud is the existing flagship. Games marked ★ are especially well suited to Nigerian events or weddings.

**Heads Up / Guess the Word and Charades are one game with two modes.** Both use a private prompt, a timer, correct/pass controls and team rotation. Only the way clues are given differs (talking vs acting). Building them once avoids duplicating the engine, content packs and UI.

### Release overview

| Release | Theme | Games |
|---|---|---|
| **Release 1** | Launch set: the core party games | Family Feud, Kahoot-style Quiz Race, Heads Up & Charades, Pictionary, Never Have I Ever |
| **Release 2** | Quiz, voting and wordplay: reuse the Release 1 engines | Live Trivia / Quiz Battle, Most Likely To, Would You Rather?, How Well Do You Know the Couple? ★, Name, Place, Animal, Thing ★, Forbidden Words, Finish the Lyrics ★, Finish the Proverb ★ |
| **Release 3** | Social, bluffing and creative | Mafia / Werewolf, The Imposter, Two Truths and a Lie, Bluff / Fake Answer, Caption This / Meme Battle, Hot Seat, Who Said It?, Emoji Decode / Rebus |
| **Release 4** | Fast-paced and quick-fire | Reaction Battle, Hot Potato / Pass the Bomb, Higher or Lower, Price Guessing Game, Odd One Out, Scale Guess, Word Reveal / Hangman |
| **Release 5** | Host-led event activities | Spin the Wheel Challenges, Truth or Dare, Talent / Dance-off Voting, Party Bingo, Scavenger Hunt, Baby Photo Guess, Guess the Song |

### Release 1: Launch set

The priority games. These cover the platform's core interaction types: team buzzers (Family Feud), a fast quiz race on everyone's phone (Kahoot-style), private prompts with a timer (Heads Up & Charades), drawing (Pictionary) and individual responses (Never Have I Ever).

| # | Game | Core experience | Possible phone interaction |
|---:|---|---|---|
| 1 | **Family Feud** (existing flagship) | Teams guess the most popular survey answers | Team buzzer, answer submission and host-controlled play |
| 2 | **Kahoot-style Quiz Race** | Questions and answer options are projected on the big screen and players race to tap the right answer on their phones | Colour/shape answer buttons, speed-based points, answer streaks and a podium reveal after each question and at the end |
| 3 | **Heads Up & Charades** (one game, two modes) | One player guesses a prompt from teammates' clues. **Guess the Word mode:** teammates describe it verbally. **Charades mode:** teammates act it out silently | Private prompt reveal, correct/pass controls, timer, team rotation and scoring |
| 4 | **Pictionary** | One player draws while others guess | Touch drawing canvas, projected live drawing, guess submission and timer |
| 5 | **Never Have I Ever** | Players respond to personal or funny statements | Individual "I have / I haven't" controls, projected tallies and optional score/lives |

### Release 2: Quiz, voting and wordplay

These reuse the quiz engine (from Kahoot-style), the prompt engine (from Heads Up & Charades) and simple voting. That makes them the cheapest way to grow the catalogue after launch.

| # | Game | Core experience | Possible phone interaction |
|---:|---|---|---|
| 6 | **Live Trivia / Quiz Battle** | Players or teams compete to answer questions. Uses the same quiz engine as Kahoot-style but supports slower formats such as team rounds, typed answers and categories | Multiple-choice or typed answers, speed scoring and streaks |
| 7 | **Most Likely To** | Participants vote for the person who best fits a prompt | Private or public voting and result reveal |
| 8 | **Would You Rather?** | Participants choose between two options | Live voting and projected result breakdown |
| 9 | **How Well Do You Know the Couple?** ★ | Guests answer questions about the couple (or birthday celebrant), then the real answers are revealed | Multiple-choice or typed answers, reveal and leaderboard |
| 10 | **Name, Place, Animal, Thing** ★ | A random letter is drawn and players fill in one word per category before time runs out | Text input per category, timer, host/peer validation and duplicate-answer scoring |
| 11 | **Forbidden Words** | Describe a word without saying a list of banned words | Private card with banned words, buzzer for the opposing team, correct/pass and timer (reuses the Heads Up & Charades engine) |
| 12 | **Finish the Lyrics** ★ | A lyric line is shown and players complete it | Typed or multiple-choice answers. Avoids the audio licensing problem of Guess the Song, though lyrics still need care |
| 13 | **Finish the Proverb** ★ | A Nigerian or African proverb is started and players complete it | Multiple-choice or typed answers |

### Release 3: Social, bluffing and creative

These need hidden information, player-written content or multi-step voting rounds.

| # | Game | Core experience | Possible phone interaction |
|---:|---|---|---|
| 14 | **Mafia / Werewolf** | Players receive secret roles and try to identify opposing roles | Private role reveal, night actions, discussion and voting |
| 15 | **The Imposter** | Everyone gets the same secret word except one player, who must bluff. Players give one-word clues, then vote on who the imposter is | Private word reveal, clue submission and voting |
| 16 | **Two Truths and a Lie** | Players identify the false statement | Statement submission and group voting |
| 17 | **Bluff / Fake Answer** | Players write fake answers to obscure questions, then vote on which answer is real. Points for finding the truth and for fooling others | Text submission and voting |
| 18 | **Caption This / Meme Battle** | A funny image is projected and players write captions; the room votes on the best | Text submission and voting |
| 19 | **Hot Seat** | One player is in the hot seat; others submit questions or predict how the player will answer | Question submission, prediction voting and reveal |
| 20 | **Who Said It?** | A quote is shown and players guess who said it: a celebrity, a guest or the host | Multiple-choice answers and reveal |
| 21 | **Emoji Decode / Rebus** | Players decode phrases, titles or expressions from visual clues | Text answer submission and timer |

### Release 4: Fast-paced and quick-fire

Short, high-energy rounds that are useful between longer games.

| # | Game | Core experience | Possible phone interaction |
|---:|---|---|---|
| 22 | **Reaction Battle** | Players compete to react as quickly as possible | Timed tap interaction and leaderboard |
| 23 | **Hot Potato / Pass the Bomb** | A hidden timer "bomb" is passed between players or teams; whoever holds it when it explodes loses a life | Answer a prompt to pass the bomb, with the countdown hidden on the server |
| 24 | **Higher or Lower** | Players guess whether the next item's value (price, population, followers, year) is higher or lower | Two-button voting with survival or points |
| 25 | **Price Guessing Game** | Players estimate the price of an item | Numeric answer submission and closest-answer scoring |
| 26 | **Odd One Out** | Four items are shown and players pick the one that doesn't belong | Multiple choice with speed scoring |
| 27 | **Scale Guess** | A clue-giver places a hidden answer on a scale (e.g. "cold ↔ hot") and their team guesses the position | Slider input and closest-guess scoring |
| 28 | **Word Reveal / Hangman** | Letters of a hidden phrase are revealed as teams guess | Letter guessing, solve attempts and a shared projected board |

### Release 5: Host-led event activities

These depend most on the host, the venue or extra content (photos, audio, physical tasks).

| # | Game | Core experience | Possible phone interaction |
|---:|---|---|---|
| 29 | **Spin the Wheel Challenges** | The wheel selects a prompt, dare, challenge or question | Host-controlled spin and participant response |
| 30 | **Truth or Dare** | Players get a truth or dare and the room votes on whether it was completed | Prompt reveal, accept/skip and room vote. Could ship as a mode of Spin the Wheel |
| 31 | **Talent / Dance-off Voting** | Live performances (dance, lip-sync, karaoke) happen in the room and guests vote | Live voting and projected results |
| 32 | **Party Bingo** | Players complete or identify items on a bingo card | Interactive card, progress tracking and win validation |
| 33 | **Scavenger Hunt** | Players or teams complete event-specific tasks | Task list, progress tracking and optional photo evidence |
| 34 | **Baby Photo Guess** | Childhood photos of guests or the celebrant are projected and players guess who each one is | Multiple-choice answers. Needs host-uploaded photos and consent |
| 35 | **Guess the Song** | Players identify a song from a short audio clue | Answer submission, buzzer or multiple choice. Needs a licensed audio strategy before it can ship |

### Notes on overlap and naming

- **Kahoot-style Quiz Race vs Live Trivia:** Both are quiz games and should share the same question-pack format and answer engine, built in Release 1. Kahoot-style is a fast, everyone-at-once race with projected questions, colour/shape buttons and a podium. Live Trivia (Release 2) adds slower formats on top of the same engine.
- **Shared engines:** Forbidden Words reuses the Heads Up & Charades prompt engine. Truth or Dare can be a mode of Spin the Wheel. Higher or Lower and Price Guessing can share content packs.
- **Trademarks:** "Kahoot", "Heads Up", "Pictionary" and "Family Feud" are names owned by other companies. They are fine as internal working names. Before a public or paid launch, choose generic product names, for example "Quiz Race", "Guess the Word", "Draw & Guess" and "Survey Says".

### Release approach

Do not attempt to ship all 35 games at once. Ship Release 1 first, then use event-host feedback, implementation effort and which games people actually request to adjust the order of later releases. Games can move between releases.

---

## 3. Application and platform name suggestions

No final platform name has been selected. These are fresh naming directions to evaluate, not previously confirmed names.

| Name | Positioning / impression | Notes |
|---|---|---|
| **GatherPlay** | Games and entertainment for groups | Clear, friendly and broad enough for events |
| **Playtide** | A wave of games and shared fun | Short, brandable-sounding and not limited to parties |
| **HuddlePlay** | Group activities and team competition | Particularly suitable for teams and corporate events |
| **PartyDeck** | A collection or deck of party games | Communicates a game library clearly |
| **OyaPlay** | Energetic, locally familiar invitation to play | Has a Nigerian flavour and could stand out locally |
| **Jolli** | Short, playful and celebratory | Flexible brand direction, but needs a clear descriptor |
| **PlayCircle** | Games that bring people together | Friendly and suitable for social and family use |
| **EventPlay** | Interactive entertainment for events | Very clear, though more descriptive than distinctive |

### Naming recommendation

Shortlist these three for deeper validation:

1. **GatherPlay**: strongest all-round description of the platform.
2. **Playtide**: strongest option if the product may grow beyond parties into broader group entertainment.
3. **OyaPlay**: strongest locally flavoured option for an initial Nigerian market.

Before choosing a name, check:

- `.com` and relevant country-domain availability
- Social media handles
- App Store and Google Play name conflicts
- Company and trademark conflicts in intended markets
- Pronunciation, spelling and recall
- Whether the name still fits if the product expands beyond parties

Do not commit to a domain, logo or legal registration based only on this shortlist. Availability has not been checked.

### Suggested positioning lines

- **GatherPlay:** Bring everyone in. Let the games begin.
- **Playtide:** Make every gathering more fun.
- **OyaPlay:** Gather. Play. Make memories.

These are draft directions, not final brand copy.

---

## 4. The shared platform experience

The most important architectural decision is to build common event infrastructure once and let each game use it.

### Shared platform capabilities

| Capability | Responsibility |
|---|---|
| Host identity | Lets hosts manage their profile, saved content and events |
| Event/session management | Creates and manages an event containing one or more games |
| Rooms and room codes | Provides a unique join destination for active sessions |
| QR joining | Lets participants join quickly from a phone camera |
| Guest participant sessions | Identifies participants without requiring full accounts |
| Host/moderator controls | Starts games, manages rounds, pauses sessions and resolves actions |
| Public display | Provides a read-only TV/projector view |
| Realtime updates | Keeps host, participant and public screens in sync |
| Timers | Supports countdowns and deadline-based game actions |
| Scoring and leaderboards | Provides reusable scoring primitives where appropriate |
| Content packs | Stores questions, prompts, categories and reusable game content |
| Event branding | Allows suitable paid tiers to customise event visuals |
| Session history | Stores completed event/game results where useful |
| Access control | Ensures each role only receives the data it is allowed to see |

### Game-specific responsibilities

Each game should own its own:

- Rules and configuration
- State model
- Valid actions
- Action validation
- State transitions
- Player-specific view
- Host view
- Public display view
- Scoring rules
- Timer behaviour where it differs from shared defaults
- Game-specific content format

For example, Mafia/Werewolf requires secret roles and private information. Pictionary needs drawing input. Most Likely To needs voting. Family Feud needs team buzzers and answer reveals. These should not be squeezed into one generic interaction model.

### Illustrative game contract

This is a conceptual starting point, not a final API contract:

```ts
interface GameDefinition<TState, TAction, TConfig> {
  id: string;
  name: string;

  createInitialState(config: TConfig): TState;

  validateAction(
    state: TState,
    action: TAction,
    actor: GameActor
  ): ValidationResult;

  transition(
    state: TState,
    action: TAction
  ): TState;

  getPlayerView(
    state: TState,
    actor: GameActor
  ): unknown;

  getPublicView(state: TState): unknown;
}
```

Keep the contract strongly typed as the real game implementations emerge. Avoid using `unknown` or a broad shared action type as an excuse to weaken validation. A discriminated union or game-specific adapters may be more appropriate.

---

## 5. Event Mode: the major platform differentiator

Event Mode should become one of the platform's defining features.

Instead of creating a separate room for every game, the host creates one event and adds a sequence of games to it.

### Example event flow

1. The MC creates an event called **Tolu's Wedding Reception**.
2. The platform generates one QR code and room code.
3. Guests join once using their phones.
4. The MC starts Never Have I Ever.
5. The MC moves to a Kahoot-style Quiz Race.
6. The MC starts Family Feud.
7. The MC finishes with Heads Up & Charades.
8. The public display transitions between games.
9. The platform shows an overall event leaderboard or final winners.

Participants should not have to rejoin between games unless the host deliberately changes the participant list or session.

### Event Mode features

**Host dashboard**
- Event title and optional branding
- Game sequence and reorder controls
- Start, pause, resume and end controls
- Participant management
- Current game and round status
- Event-wide leaderboard
- Host notes and game configuration

**Participant experience**
- One QR/code join
- Persistent guest identity during the event
- Clear indication of the current game
- Game-specific controls
- Reconnection support
- No forced account creation

**Public display**
- Event welcome screen
- QR code and join instructions
- Game-specific projected views
- Between-game transitions
- Round results
- Event-wide leaderboard
- Winner announcement

### Event-level scoring

Not every game needs to contribute to an overall leaderboard. Make this configurable.

Possible options:
- Game winner receives event points.
- Top three receive weighted points.
- Host manually awards bonus points.
- Some games are marked as non-scoring icebreakers.
- Individual and team leaderboards are supported where the game allows them.

Do not force a single scoring formula on every game.

---

## 6. Technical direction

### Existing Family Feud baseline

The existing project currently uses:

- Next.js 16, React 19 and TypeScript
- Tailwind CSS 4
- Socket.IO 4
- SQLite through Node's built-in `node:sqlite`
- Zod 4
- GSAP and Motion
- Custom Node server
- Docker deployment with persistent SQLite storage
- GitHub Actions build/deploy workflow
- Bun and Node.js 22.18+

The current app includes:
- `/host`: moderator controls
- `/join`: participant/team joining
- `/display/:room`: public projected display
- `/host/packs`: question pack management

The current architecture uses an in-memory room manager and per-room command queues alongside SQLite persistence. That makes the current deployment effectively single-server unless the room coordination layer is redesigned.

### Planned Clerk + Convex direction

The proposed migration is:

- **Clerk:** host identity and authentication.
- **Convex:** application data, backend functions, realtime subscriptions and scheduled functions.
- **Guest participant sessions:** guests join through a QR code or room code without creating Clerk accounts.
- **Public display:** read-only public view with strict server-side data filtering.

The migration plan already exists as a separate implementation document:

`family-feud-clerk-convex-migration-plan.md`

### Important migration rules

1. Finish the Family Feud migration before extracting the wider platform.
2. Preserve the existing game engine and rules where possible.
3. Do not rewrite the whole app just to introduce Clerk and Convex.
4. Preserve role-specific data boundaries. Never send hidden answers or secret roles to clients and rely on UI hiding.
5. Use server-side validation for every game action.
6. Use idempotency protection for commands that may be retried.
7. Model timers around server-side deadlines and scheduled functions, not one database write per countdown second.
8. Keep the current production version stable until the replacement has passed testing.
9. Back up and verify existing data before migration.
10. Recheck Clerk and Convex pricing, limits and current product capabilities before implementation. Free tiers are suitable for an initial controlled launch, not a promise of unlimited production capacity.

### Suggested conceptual data model

The exact schema should be decided after inspecting the existing code and migration plan. At a high level, expect concepts such as:

- `users`: host accounts and profile data
- `events`: an event created by a host
- `eventGames`: ordered games configured for an event
- `rooms`: joinable live room/session information
- `participants`: guest identities and event participation
- `gameSessions`: individual game instances and state
- `gameEvents`: validated actions or an event log where needed
- `contentPacks`: reusable questions, prompts and categories
- `eventResults`: final results and event-level scoring

Avoid prematurely creating a complex generic schema. Model actual use cases and access patterns.

### Realtime and concurrency

The current Family Feud room manager serialises commands per room. When moving to Convex, preserve the important guarantees:

- Two simultaneous actions must not corrupt game state.
- Duplicate requests must not award points twice.
- Stale actions must be rejected.
- Only authorised actors may perform an action.
- Hidden information must remain hidden.
- A reconnecting client must receive the correct current view.

Convex mutations should be the authoritative state-changing boundary. Do not let clients directly patch game state.

---

## 7. Content strategy and local relevance

The platform's content can be a major reason for people to return. Build a pack system that supports both general-purpose and locally relevant content.

### Suggested content categories

- Nigerian pop culture
- Afrobeats and music
- Nollywood
- Nigerian food and culture
- Nigerian slang and expressions
- Sports and football
- General knowledge
- Couples and relationship games
- Weddings and bridal showers
- Birthdays and celebrations
- Family-friendly games
- Corporate team-building
- School and student events
- Friends and house parties

### Content pack capabilities

- Default platform packs
- Host-created private packs
- Duplicate and edit an existing pack
- Import/export in a documented format
- Category and difficulty labels
- Pack preview before a game starts
- Versioning or safe editing for packs used in saved events
- Future community marketplace

For Guess the Song, use properly licensed audio, platform-approved integrations or audio supplied by the rights holder/user with appropriate rights. Do not assume popular songs can be embedded or streamed freely.

---

## 8. Monetisation strategy

Do not make monetisation the first engineering milestone. First establish that people use the games at real events and that hosts want to run more than one session.

### Model 1: Pay per event

Hosts pay for a single event package.

Possible paid features:
- Larger participant limits
- Multiple games in one event
- Custom event branding
- Longer event/session duration
- Premium game packs
- Event results and downloadable summaries

This is a natural fit for weddings, birthdays and one-off events.

### Model 2: Host subscription

A monthly or annual plan for people who host events regularly.

Potential features:
- More or unlimited event sessions within fair-use limits
- Saved event templates
- Custom branding
- Premium content packs
- Larger rooms
- Participant and result history
- Host/team management
- Advanced event controls

Potential customers include MCs, event planners, schools and corporate facilitators.

### Model 3: Corporate and event packages

Offer custom experiences for organisations and larger events.

Potential features:
- Organisation branding
- Custom question packs
- Dedicated event configuration
- Larger participant capacity
- Event support
- Custom reports or results
- Optional facilitator/host tools

This may support higher-value contracts than a low-priced consumer subscription.

### Model 4: Content marketplace

Allow approved creators to publish game packs.

Possible approach:
- Creators submit packs.
- Platform reviews quality and rights.
- Hosts purchase or subscribe to packs.
- Revenue is shared with creators.

This should come after the platform has an active host base and enough demand to support creators.

### Monetisation principles

- Keep basic joining friction low.
- Do not require guests to pay or create accounts just to participate in a host's event.
- Charge the organiser or host for premium event capabilities.
- Test willingness to pay before building a large billing system.
- Avoid building subscriptions, payment infrastructure and a marketplace during the initial game-platform migration.

---

## 9. Product roadmap

This roadmap is deliberately staged. Each phase should produce a working result before the next one expands the scope.

### Phase 0: Stabilise and document Family Feud

**Goal:** Establish a reliable flagship and a clear baseline.

Tasks:
- Review the full current repository and production configuration.
- Confirm the current game rules and edge cases.
- Add or improve tests around state transitions and command validation.
- Document the current database and data migration requirements.
- Confirm deployment, backups, logs and recovery procedures.
- Record current performance and operational limitations.

**Exit criteria:** Family Feud behaviour is documented, critical flows are tested, and the migration baseline is understood.

### Phase 1: Migrate Family Feud to Clerk + Convex

**Goal:** Replace device-bound moderator identity and the current persistence/realtime approach without changing the game experience unnecessarily.

Tasks:
- Complete the existing Clerk + Convex migration plan.
- Add Clerk host authentication.
- Preserve guest joining for teams/participants.
- Move persistence and authoritative game actions to Convex.
- Implement realtime subscriptions.
- Implement deadline-based timers and scheduled functions.
- Preserve role-specific host, participant and public views.
- Migrate existing packs and any data that must be retained.
- Test reconnects, duplicate actions, concurrency and deployment rollback.

**Exit criteria:** Family Feud works reliably on the new infrastructure and the old production deployment can be retired safely.

### Phase 2: Extract reusable platform infrastructure

**Goal:** Identify and separate the common event capabilities from Family Feud-specific rules.

Tasks:
- Introduce host-owned events/sessions.
- Create reusable room and guest participant handling.
- Standardise QR and room-code joining.
- Create shared host and public display shells.
- Define game registration and configuration conventions.
- Define reusable timer, scoring and leaderboard primitives.
- Establish server-side permissions and role-specific views.
- Keep Family Feud working as the first game integrated with the platform layer.

**Exit criteria:** A second game can use the shared room, host, participant and display infrastructure without copying Family Feud's implementation.

### Phase 3: Build the Release 1 games

**Goal:** Ship the launch set and validate that the platform can support different game mechanics.

Family Feud is already done. Build the other four Release 1 games in this order:

1. **Kahoot-style Quiz Race**
   - Shared quiz engine and question-pack format (reused later by Live Trivia)
   - Question and options projected on the big screen
   - Colour/shape answer buttons on phones
   - Speed-based points and answer streaks
   - Podium reveal between questions and at the end

2. **Heads Up & Charades** (one game, two modes)
   - Shared prompt packs and categories
   - Mode selection: Guess the Word (verbal clues) or Charades (acting only)
   - Private prompt delivery to the guessing/acting player's phone
   - Timer
   - Correct/pass controls
   - Team rotation and scoring

3. **Never Have I Ever**
   - Statement packs with family-friendly and adult categories
   - Individual "I have / I haven't" responses
   - Projected tallies and reveal
   - Optional score or lives

4. **Pictionary**
   - Word/prompt packs
   - Touch drawing canvas on the drawer's phone
   - Live drawing streamed to the public display
   - Guess submission with automatic or host-confirmed matching
   - Timer, turn rotation and scoring

**Exit criteria:** All five Release 1 games work with shared event infrastructure, while each keeps its own rules and interaction model.

### Phase 4: Create the central game library and lobby

**Goal:** Make the platform feel like one coherent product.

Tasks:
- Build a game catalogue.
- Add game descriptions and supported player formats.
- Show available content packs.
- Let a host configure a game before starting.
- Allow a host to create an event and select a game.
- Provide a consistent participant joining experience.
- Provide a consistent public display shell.

**Exit criteria:** A host can discover, configure and start multiple games from one product experience.

### Phase 5: Launch Event Mode

**Goal:** Let hosts run an entire event using one join code and a sequence of games.

Tasks:
- Create event setup and event branding.
- Add/reorder games in an event.
- Keep participant identities across games.
- Transition the public display between games.
- Add event-level leaderboard options.
- Support breaks and non-scoring games.
- Add event summary/results.

**Exit criteria:** A host can run a multi-game event without guests having to rejoin between each game.

### Phase 6: Ship Releases 2 to 5

**Goal:** Expand the catalogue after the Release 1 games are validated.

Follow the release groups in section 2:

- **Release 2: Quiz, voting and wordplay.** Live Trivia, Most Likely To, Would You Rather?, How Well Do You Know the Couple?, Name, Place, Animal, Thing, Forbidden Words, Finish the Lyrics and Finish the Proverb.
- **Release 3: Social, bluffing and creative.** Mafia / Werewolf, The Imposter, Two Truths and a Lie, Bluff / Fake Answer, Caption This / Meme Battle, Hot Seat, Who Said It? and Emoji Decode / Rebus.
- **Release 4: Fast-paced and quick-fire.** Reaction Battle, Hot Potato / Pass the Bomb, Higher or Lower, Price Guessing Game, Odd One Out, Scale Guess and Word Reveal / Hangman.
- **Release 5: Host-led event activities.** Spin the Wheel Challenges, Truth or Dare, Talent / Dance-off Voting, Party Bingo, Scavenger Hunt, Baby Photo Guess and Guess the Song.

Games can move between releases. Prioritise based on real host requests and implementation cost, not catalogue size.

### Phase 7: Validate and introduce monetisation

**Goal:** Find a repeatable business model.

Tasks:
- Interview MCs, planners and event organisers.
- Run pilot events.
- Track event creation, successful joins, games started and completed, repeat hosts and participant drop-off.
- Test pay-per-event pricing.
- Test a host subscription with a small group.
- Introduce payment processing only after a model has evidence behind it.
- Add corporate packages if organisations show demand.

**Exit criteria:** There is evidence that a specific customer segment repeatedly uses the product and is willing to pay for defined value.

### Phase 8: Marketplace and advanced capabilities

Only pursue once the core platform has repeat usage.

Possible additions:
- Community-created content packs
- Creator revenue sharing
- More event branding controls
- Organisation/team accounts
- Event analytics
- Certificates and winner exports
- More advanced event templates
- Additional game formats

---

## 10. What to measure

Avoid treating the number of games shipped as the main success metric.

### Activation
- Events created
- Percentage of events that successfully start a game
- Time from event creation to first participant joining
- QR join success rate

### Engagement
- Average participants per event
- Games played per event
- Percentage of events that finish a game
- Participant drop-off during a session
- Reconnect rate and failed actions

### Retention
- Hosts who create another event
- Events per host per month
- Hosts who use more than one game
- Repeat usage by MCs and event organisers

### Revenue
- Free-to-paid host conversion
- Revenue per paid event
- Subscription retention
- Corporate package enquiries and conversions
- Content pack purchases, if a marketplace is launched

### Reliability
- Failed game actions
- Realtime delivery delays
- Timer/scheduling errors
- Session recovery success
- Data integrity issues

---

## 11. Risks and decisions to avoid

1. **Building too many games at once:** This creates a broad but shallow product. Ship a small set and validate it.
2. **Over-generalising the game engine:** Shared infrastructure is good; forcing every game's rules into one generic state model is not.
3. **Rewriting the working game unnecessarily:** Preserve the existing Family Feud engine where possible.
4. **Exposing hidden game information:** Secret roles, unrevealed answers and private submissions must be filtered on the server.
5. **Making guests register:** Guest joining is a core product advantage. Keep it simple.
6. **Building payments too early:** Validate repeat usage and willingness to pay first.
7. **Launching a marketplace too early:** A marketplace needs creators and buyers. Build it only when both sides have a reason to participate.
8. **Depending on unlicensed music:** Guess the Song needs a rights-aware audio strategy.
9. **Ignoring event conditions:** Games must work on unreliable mobile networks, shared Wi-Fi and large projected displays.
10. **Treating free infrastructure tiers as permanent:** Monitor actual usage and plan upgrades before limits become an event-day failure.

---

## 12. Recommended immediate priorities

The practical order is:

1. Keep Family Feud as the flagship and stabilise it.
2. Complete the Clerk + Convex migration using the separate migration implementation plan.
3. Extract reusable event, room, participant, host and display infrastructure.
4. Build the rest of Release 1: Kahoot-style Quiz Race, Heads Up & Charades, Never Have I Ever and Pictionary.
5. Launch the central game library.
6. Build Event Mode so guests join once and play multiple games.
7. Pilot with Nigerian MCs, wedding planners, birthday organisers and corporate event hosts.
8. Use pilot feedback and repeat usage to choose the next games.
9. Test pay-per-event and host subscription pricing.
10. Expand into corporate packages and a content marketplace only when demand supports them.

## Final product direction

Build a **digital party and event entertainment platform**, not simply a Family Feud website with a collection of unrelated games.

The strongest initial proposition is straightforward:

- Hosts create an event.
- Guests join once using a QR code.
- The host runs several interactive games.
- Everyone follows along on their phones and a shared screen.
- The platform handles the event, participants, game flow and results.

That is the foundation worth building. The catalogue can grow over time without having to rebuild the platform every time a new game is added.
