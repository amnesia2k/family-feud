import type { PlayerRef } from "../../src/platform/game-plugin.ts";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { sha256Hex } from "./tokens";

/** A phone in a room, as the platform passes it around. */
export interface Participant extends PlayerRef {
  name: string;
  avatar: string | null;
  /** Its ID in the presence component: the seat in seat-based games, else the participant ID. */
  presenceId: string;
}

/** Prefix for phones that joined before participants existed (see schema: teamSessions). */
const LEGACY_PREFIX = "legacy-";

/** The phone a token belongs to in this room, or null if it holds no place here. */
export async function participantForToken(ctx: QueryCtx, roomId: Id<"rooms">, token: string | undefined): Promise<Participant | null> {
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await ctx.db
    .query("participants")
    .withIndex("by_room_and_token", (q) => q.eq("roomId", roomId).eq("tokenHash", tokenHash))
    .unique();
  if (row) {
    const seat = row.seat ?? null;
    return { participantId: row._id, seat, name: row.name, avatar: row.avatar ?? null, presenceId: seat ?? row._id };
  }
  // A Survey Says phone that joined before M3 step 3. Remove with teamSessions.
  const legacy = await ctx.db
    .query("teamSessions")
    .withIndex("by_room_and_token", (q) => q.eq("roomId", roomId).eq("tokenHash", tokenHash))
    .unique();
  if (!legacy) return null;
  return { participantId: `${LEGACY_PREFIX}${legacy.team}`, seat: legacy.team, name: "", avatar: null, presenceId: legacy.team };
}

/** Free a seat: every phone holding it (new or legacy) stops working at once. */
export async function removeSeatHolders(ctx: MutationCtx, roomId: Id<"rooms">, seat: string): Promise<void> {
  const holders = await ctx.db
    .query("participants")
    .withIndex("by_room_and_seat", (q) => q.eq("roomId", roomId).eq("seat", seat))
    .collect();
  for (const h of holders) await ctx.db.delete(h._id);
  if (seat !== "A" && seat !== "B") return;
  const legacy = await ctx.db
    .query("teamSessions")
    .withIndex("by_room_and_team", (q) => q.eq("roomId", roomId).eq("team", seat))
    .collect();
  for (const l of legacy) await ctx.db.delete(l._id);
}

/** How many player-mode phones a room has, to enforce the game's limit. */
export async function playerCount(ctx: QueryCtx, roomId: Id<"rooms">, limit: number): Promise<number> {
  const rows = await ctx.db
    .query("participants")
    .withIndex("by_room_and_seat", (q) => q.eq("roomId", roomId).eq("seat", undefined))
    .take(limit + 1);
  return rows.length;
}
