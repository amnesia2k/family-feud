import type { ZodType } from "zod";

// The shape every game on PartyDeck plugs in with (docs/platform-plan.md §3.5).
// A plugin is pure: no Convex, no React. The platform stores its state whole,
// runs its commands, schedules its timers and serves its views; the game owns
// the rules, the state's shape and what each screen may see.

/** Who sent a command, as the platform knows them. */
export type PlatformActor =
  | { role: "host" }
  | { role: "system" }
  /** A phone. `seat` is the team seat it holds in seat-based games, else null. */
  | { role: "player"; participantId: string; seat: string | null };

export type EngineResult<S> = { ok: true; state: S } | { ok: false; error: string; code: string };

/**
 * Who is connected right now, by presence ID: the seat for seat-based games,
 * the participant ID for player games, and "display" for the TV.
 */
export type OnlineSet = ReadonlySet<string>;

/** How a room shows up in the host's list of games. */
export interface RoomSummary {
  /** Where the game is, for the status chip. */
  phase: "lobby" | "playing" | "finished";
  /** The chip's words: "Waiting for teams", "Round 2", "Ended". */
  label: string;
  /** Teams or top players with their scores, if the game keeps score. */
  scores: { name: string; score: number }[];
  /** A line under the scores: the pack's name, the question. */
  detail: string;
}

/** What a new game is made from. `pack` is already parsed by the plugin's pack format. */
export interface CreateInput<Settings, Pack> {
  roomId: string;
  code: string;
  settings: Settings;
  pack: Pack | null;
  now: number;
}

/**
 * One finishing place in an ended game, for Event Mode's leaderboard.
 * `ids` are participant IDs (player games) or seats (seat games); ties
 * share a place.
 */
export interface Placing {
  place: number;
  ids: string[];
}

/** One problem the pack editor shows. Errors block play; warnings are advice. */
export interface PackIssueBase {
  level: "error" | "warning";
}

/**
 * How a game's question packs are made, checked and listed. `Detail` is the
 * game's own facts for the pack list (question counts and the like).
 */
export interface PackFormat<Pack, Detail = unknown> {
  /** Packs that ship with the game, by ID. Read-only; hosts duplicate them to edit. */
  builtIn: Record<string, Pack>;
  /** Validates stored or imported data. */
  parse(data: unknown): { pack: Pack } | { error: string };
  /** Whether the pack is complete enough to start a game with. */
  isPlayable(pack: Pack): boolean;
  /** A new, empty pack for the editor. */
  blank(): Pack;
  /** Everything the editor should point out. */
  validate(pack: Pack): PackIssueBase[];
  /** Fills fields an imported file may leave out, before `parse` sees it. */
  importDefaults?(data: unknown): unknown;
  name(pack: Pack): string;
  /** The pack as stored: its ID is always the document's. */
  withId(pack: Pack, id: string): Pack;
  /** The game's own facts for the pack list. */
  detail(pack: Pack): Detail;
}

/** One row of a host's pack list. `detail` is the game's (PackFormat.detail). */
export interface PackSummary<Detail = unknown> {
  id: string;
  gameId: string;
  name: string;
  builtIn: boolean;
  playable: boolean;
  /** Error-level issues: why the pack can't start a game yet. */
  errors: number;
  updatedAt: number;
  detail: Detail;
}

/** A phone as the game sees it: its participant ID, and its seat in seat-based games. */
export interface PlayerRef {
  participantId: string;
  seat: string | null;
}

/** A team seat in a seat-based game, for the join screen. */
export interface SeatInfo {
  id: string;
  name: string;
  /** A phone holds it now. */
  claimed: boolean;
  /** It has a team name (so a lost phone can rejoin it), as opposed to a blank seat. */
  named: boolean;
  avatar: string | null;
}

/**
 * How phones join. "seats": each phone claims one of a fixed set of team
 * seats (Survey Says' two buzzers). "players": every phone is its own
 * player (quizzes, voting games).
 */
export type JoinRules<S, Command> =
  | {
      mode: "seats";
      seats(state: S): SeatInfo[];
      /** Whether a phone may name a new team now (not just rejoin one). */
      open(state: S): boolean;
      /** Take a seat. With a name it names the team; without, it rejoins a named one. */
      claim(seat: string, name: string | undefined, avatar: string | undefined): Command;
      /** The host freed a seat (lost or swapped phone). */
      release(seat: string): Command;
    }
  | {
      mode: "players";
      /** Whether new players may join now. */
      open(state: S): boolean;
      maxPlayers: number;
      join(participantId: string, name: string, avatar: string | undefined): Command;
      /** The host removed a player. */
      leave(participantId: string): Command;
    };

export interface GamePlugin<S, Command, Settings, Pack, HostView, DisplayView, PlayerView> {
  /** Stable ID, stored on rooms and packs. Never rename one. */
  id: string;
  name: string;
  /**
   * A test game: rooms can only be created where the deployment sets
   * PARTYDECK_DEV_GAMES=1 (dev), and its setup page 404s in production.
   */
  devOnly?: boolean;
  /** Checks the settings a host sends when creating a game. */
  settings: ZodType<Settings>;
  /** Present when games start from a pack; the platform loads and parses it. */
  packs?: PackFormat<Pack>;
  /** Checks a host command's payload. Stage and role checks are the engine's. */
  hostCommand: ZodType<Command>;
  /** Checks a phone's command payload. */
  playerCommand: ZodType<Command>;
  join: JoinRules<S, Command>;
  /** A phone changes its avatar. The engine checks the ID and who may change it when. */
  setAvatar(player: PlayerRef, avatar: string): Command;

  /** Why these settings can't start with this pack ("needs 5 questions"), or null. */
  checkStart?(settings: Settings, pack: Pack | null): string | null;
  create(input: CreateInput<Settings, Pack>): S;
  /** The pure reducer. `stageId` is the stage the sender saw, for stale-screen checks. */
  apply(state: S, actor: PlatformActor, command: Command, now: number, stageId?: number): EngineResult<S>;
  /** Bumped by every accepted command; stored beside the state. */
  revision(state: S): number;

  /** Running countdowns by kind, each with its deadline (null when stopped). */
  timers(state: S): Record<string, number | null>;
  /**
   * The system command to run when a timer of this kind reaches its deadline.
   * The platform only runs it once the deadline has passed and still matches.
   */
  timeout(kind: string): Command;

  hostView(state: S, online: OnlineSet): HostView;
  displayView(state: S, online: OnlineSet): DisplayView;
  playerView(state: S, online: OnlineSet, player: PlayerRef): PlayerView;
  summary(state: S): RoomSummary;
  /**
   * Finishing places once the game has ended (place 1 won), or null while it
   * is still going. Event Mode turns them into event points. A game without
   * it never scores at events.
   */
  placings?(state: S): Placing[] | null;
}

/**
 * A plugin with its types erased, for the registry. The platform only ever
 * passes a plugin's own values back to it (state it created, commands its
 * schemas parsed), so the erasure can't mix two games' data.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above: erased on purpose, typed again inside each plugin.
export type AnyGamePlugin = GamePlugin<any, any, any, any, any, any, any>;
