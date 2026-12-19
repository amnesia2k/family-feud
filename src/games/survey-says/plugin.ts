import { z } from "zod";
import { placingsFromScores } from "../../platform/event-scoring.ts";
import type { AnyGamePlugin, GamePlugin, OnlineSet, Placing, PlatformActor, RoomSummary } from "../../platform/game-plugin.ts";
import { applyCommand, createGame } from "./engine.ts";
import { blankPack, fillImportDefaults, isPlayable, parsePack, validatePack } from "./pack.ts";
import { hostCommandSchema, teamCommandSchema, type Actor, type Command } from "./protocol.ts";
import { STARTER_PACK, STARTER_PACK_ID } from "./starter-pack.ts";
import { DEFAULT_RULES, gameRulesSchema, packFitsRules, type GameRules } from "./rules.ts";
import type { GameState, Pack, Stage, TeamId } from "./types.ts";
import { hostView, publicView, teamView, type HostView, type Presence, type PublicView, type TeamView } from "./views.ts";

/** Survey Says' facts for the pack list (PackSummary.detail). */
export interface SurveySaysPackDetail {
  /** Counts written for rehearsal rather than taken from a real survey. */
  practice: boolean;
  /** Main questions, so the create screen can warn when the rules need more rounds. */
  mainQuestions: number;
}

function surveySaysPackDetail(pack: Pack): SurveySaysPackDetail {
  return { practice: pack.practice, mainQuestions: pack.main.length };
}

/** Survey Says' ID on rooms and packs. Never rename it: stored rows use it. */
export const SURVEY_SAYS_ID = "survey-says";

const teamName = z.string().trim().min(1, "Name both teams.").max(30);

export const surveySaysSettings = z
  .object({
    /** Optional: teams usually name themselves when their phone joins. */
    teamNames: z.tuple([teamName, teamName]).optional(),
    prize: z.string().trim().max(80).default(""),
    rules: gameRulesSchema.default(DEFAULT_RULES),
  })
  .refine((s) => !s.teamNames || s.teamNames[0].toLowerCase() !== s.teamNames[1].toLowerCase(), "Give the teams different names.");

export type SurveySaysSettings = z.infer<typeof surveySaysSettings>;

/** Team phones are seats "A" and "B"; anything else is not a Survey Says phone. */
function toActor(actor: PlatformActor): Actor | null {
  if (actor.role !== "player") return actor;
  return actor.seat === "A" || actor.seat === "B" ? { role: "team", team: actor.seat } : null;
}

/** The engine's presence shape, from the platform's set of connected IDs. */
function presenceOf(online: OnlineSet): Presence {
  return { A: online.has("A"), B: online.has("B"), display: online.has("display") };
}

type TimerKind = "clock" | "fastMoney";

/** The deadline each countdown is running to, or null when it isn't running. */
export function timerDeadline(state: GameState, kind: TimerKind): number | null {
  if (kind === "clock") return state.clock?.deadline ?? null;
  if (state.stage !== "fmTurn" || !state.fastMoney) return null;
  const turn = state.fastMoney.turns[state.fastMoney.turn];
  return turn.status === "running" ? turn.deadline : null;
}

/** Where the game is, in the words a host would use. */
function phaseOf(stage: Stage): Pick<RoomSummary, "phase" | "label"> {
  if (stage === "lobby") return { phase: "lobby", label: "Waiting for teams" };
  if (stage === "final") return { phase: "finished", label: "Ended" };
  if (stage.startsWith("fm")) return { phase: "playing", label: "Fast Money" };
  if (stage === "roundResult") return { phase: "playing", label: "Between rounds" };
  return { phase: "playing", label: "Round in play" };
}

/**
 * Finishing places at the end, by seat. The declared winner comes first even
 * if Fast Money left the scores level; without one, the higher score wins and
 * a tie shares first place.
 */
function placings(state: GameState): Placing[] | null {
  if (state.stage !== "final") return null;
  const { A, B } = state.teams;
  if (state.winner) return [{ place: 1, ids: [state.winner] }, { place: 2, ids: [state.winner === "A" ? "B" : "A"] }];
  return placingsFromScores([{ id: "A", score: A.score }, { id: "B", score: B.score }]);
}

export const surveySays: GamePlugin<GameState, Command, SurveySaysSettings, Pack, HostView, PublicView, TeamView | PublicView> = {
  id: SURVEY_SAYS_ID,
  name: "Survey Says",
  settings: surveySaysSettings,
  packs: {
    builtIn: { [STARTER_PACK_ID]: STARTER_PACK },
    parse: parsePack,
    isPlayable,
    blank: () => blankPack(),
    validate: validatePack,
    importDefaults: fillImportDefaults,
    name: (pack) => pack.name,
    withId: (pack, id) => ({ ...pack, id }),
    detail: surveySaysPackDetail,
  },
  hostCommand: hostCommandSchema,
  playerCommand: teamCommandSchema,

  join: {
    mode: "seats",
    seats: (state) =>
      (["A", "B"] as const).map((t) => ({
        id: t,
        name: state.teams[t].name,
        claimed: state.teams[t].claimed,
        named: state.teams[t].named !== false,
        avatar: state.teams[t].avatar ?? null,
      })),
    open: (state) => state.stage === "lobby",
    claim: (seat, name, avatar) => ({ type: "claimTeam", team: seat as TeamId, name, avatar }),
    release: (seat) => ({ type: "releaseTeam", team: seat as TeamId }),
  },
  setAvatar: (player, avatar) => ({ type: "setAvatar", team: player.seat as TeamId, avatar }),

  checkStart(settings: { rules: GameRules }, pack) {
    if (!pack) return "Pick a question pack.";
    if (!isPlayable(pack)) return "That pack has validation errors. Fix them in the editor first.";
    return packFitsRules(pack.main.length, settings.rules);
  },

  create({ roomId, code, settings, pack, now }) {
    if (!pack) throw new Error("Survey Says needs a pack; checkStart guards this.");
    return createGame({ roomId, code, pack, teamNames: settings.teamNames, prize: settings.prize, rules: settings.rules, now });
  },

  apply(state, actor, command, now, stageId) {
    const engineActor = toActor(actor);
    if (!engineActor) return { ok: false, error: "This phone has no team.", code: "forbidden" };
    return applyCommand(state, engineActor, command, now, stageId);
  },

  revision: (state) => state.revision,

  timers: (state) => ({ clock: timerDeadline(state, "clock"), fastMoney: timerDeadline(state, "fastMoney") }),
  timeout: (kind) => ({ type: kind === "fastMoney" ? "fmTimeout" : "clockTimeout" }),

  hostView: (state, online) => hostView(state, presenceOf(online)),
  displayView: (state, online) => publicView(state, presenceOf(online)),
  playerView: (state, online, { seat }) => (seat === "A" || seat === "B" ? teamView(state, presenceOf(online), seat) : publicView(state, presenceOf(online))),

  summary: (state) => ({
    ...phaseOf(state.stage),
    scores: (["A", "B"] as const).map((t) => ({ name: state.teams[t].name, score: state.teams[t].score })),
    detail: state.pack.name,
  }),
  placings,
};

/** The same plugin, erased for the registry. */
export const surveySaysPlugin: AnyGamePlugin = surveySays;
