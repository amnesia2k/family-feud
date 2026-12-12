"use client";

import { useQuery } from "convex/react";
import { SURVEY_SAYS_ID, type SurveySaysPackDetail } from "@/games/survey-says/plugin.ts";
import type { Pack } from "@/games/survey-says/types.ts";
import type { PackSummary } from "@/platform/game-plugin.ts";
import { api } from "../../../convex/_generated/api";

/**
 * The pack functions serve every game, so they return `unknown` packs. The
 * server re-parses each pack with Survey Says' format before it leaves, which
 * is what makes these casts safe (like Viewed for room views).
 */
export function useSurveySaysPacks(): PackSummary<SurveySaysPackDetail>[] | undefined {
  return useQuery(api.packs.list, { gameId: SURVEY_SAYS_ID }) as PackSummary<SurveySaysPackDetail>[] | undefined;
}

/** A pack from api.packs.get/create/save, which only ever returns Survey Says packs for this game id. */
export function asPack(pack: unknown): Pack {
  return pack as Pack;
}

export { SURVEY_SAYS_ID };
