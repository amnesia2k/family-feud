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

/** Who is connected right now: participant or seat IDs, plus "display" for the TV. */
export type OnlineSet = ReadonlySet<string>;

/** How a room shows up in the host's list of games. */
export interface RoomSummary {
  /** Where the game is, for the status chip. */
  phase: "lobby" | "playing" | "finished";
  /** The chip's words: "Waiting for teams", "Round 2", "Finished". */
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

/** A game's question/prompt format, if it uses packs. */
export interface PackFormat<Pack> {
  /** Packs that ship with the game, by ID. Read-only; hosts duplicate them to edit. */
  builtIn: Record<string, Pack>;
  /** Validates stored or imported data. */
  parse(data: unknown): { pack: Pack } | { error: string };
  /** Whether the pack is complete enough to start a game with. */
  isPlayable(pack: Pack): boolean;
}

export interface GamePlugin<S, Command, Settings, Pack, HostView, DisplayView, PlayerView> {
  /** Stable ID, stored on rooms and packs. Never rename one. */
  id: string;
  name: string;
  /** Checks the settings a host sends when creating a game. */
  settings: ZodType<Settings>;
  /** Present when games start from a pack; the platform loads and parses it. */
  packs?: PackFormat<Pack>;
  /** Checks a host command's payload. Stage and role checks are the engine's. */
  hostCommand: ZodType<Command>;
  /** Checks a phone's command payload. */
  playerCommand: ZodType<Command>;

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
  playerView(state: S, online: OnlineSet, seat: string | null): PlayerView;
  summary(state: S): RoomSummary;
}

/**
 * A plugin with its types erased, for the registry. The platform only ever
 * passes a plugin's own values back to it (state it created, commands its
 * schemas parsed), so the erasure can't mix two games' data.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above: erased on purpose, typed again inside each plugin.
export type AnyGamePlugin = GamePlugin<any, any, any, any, any, any, any>;
