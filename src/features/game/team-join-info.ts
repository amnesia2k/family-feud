import type { FunctionReturnType } from "convex/server";
import type { TeamId } from "@/games/survey-says/types.ts";
import type { SeatInfo } from "@/platform/game-plugin.ts";
import type { api } from "../../../convex/_generated/api";

type JoinInfo = NonNullable<FunctionReturnType<typeof api.participants.joinInfo>>;

const EMPTY_SEAT: SeatInfo = { id: "", name: "", claimed: false, named: false, avatar: null };

/**
 * The platform's join info in Survey Says' terms: its two seats as teams A
 * and B, and whether new teams may form (the lobby).
 */
export function teamJoinInfo(info: JoinInfo) {
  const seat = (id: TeamId) => info.seats?.find((s) => s.id === id) ?? { ...EMPTY_SEAT, id };
  return {
    ...info,
    yourTeam: (info.you?.seat ?? null) as TeamId | null,
    lobby: info.open,
    teams: { A: seat("A"), B: seat("B") },
  };
}
