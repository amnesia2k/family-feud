import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { lookValidator } from "./model/look";

const teamId = v.union(v.literal("A"), v.literal("B"));

export default defineSchema({
  /**
   * A host account. Clerk owns sign-in; this row is our copy of the profile so
   * games and packs can point at a real user. Kept in sync by Clerk's webhook
   * (convex/http.ts); `users.ensure` creates it on first visit if the webhook
   * has not arrived yet, which is why the profile fields are optional.
   */
  users: defineTable({
    /** Clerk user ID (`user_...`), the `subject` of the Clerk token. */
    clerkId: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    username: v.optional(v.string()),
    email: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    /** Fonts and palette for their pages, TV board and guests' phones (src/platform/look.ts). */
    look: v.optional(lookValidator),
  }).index("by_clerk_id", ["clerkId"]),

  /**
   * One live game. `state` is the game plugin's state (each game's engine
   * owns its shape and validates every change), so it is stored whole
   * instead of re-describing ~200 nested fields here. The columns beside it
   * are copies for indexes and lists.
   */
  rooms: defineTable({
    code: v.string(),
    /** Which game (src/games/registry.ts). Missing on rooms made before M3: those are Survey Says. */
    gameId: v.optional(v.string()),
    /** The host who created the room. */
    ownerId: v.id("users"),
    state: v.any(),
    revision: v.number(),
    updatedAt: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_owner_and_updated", ["ownerId", "updatedAt"]),

  /**
   * Which phone holds a team slot. Only the SHA-256 of the phone's random
   * token is stored, so a database read cannot be replayed as a phone.
   */
  teamSessions: defineTable({
    roomId: v.id("rooms"),
    team: teamId,
    tokenHash: v.string(),
    createdAt: v.number(),
  })
    .index("by_room_and_team", ["roomId", "team"])
    .index("by_room_and_token", ["roomId", "tokenHash"]),

  /**
   * Results of commands already applied, keyed by the client's action ID, so
   * a retry after a lost reply returns the first result instead of acting
   * twice. Pruned daily (crons.ts).
   */
  actions: defineTable({
    roomId: v.id("rooms"),
    actionId: v.string(),
    result: v.object({
      ok: v.boolean(),
      error: v.optional(v.string()),
      code: v.optional(v.string()),
      revision: v.optional(v.number()),
    }),
    createdAt: v.number(),
  })
    .index("by_room_and_action", ["roomId", "actionId"])
    .index("by_created", ["createdAt"]),

  /** A host's question packs. `data` is validated by its game's pack format. */
  packs: defineTable({
    ownerId: v.id("users"),
    /** Which game the pack is for. Missing on packs made before M3: those are Survey Says. */
    gameId: v.optional(v.string()),
    name: v.string(),
    data: v.any(),
    updatedAt: v.number(),
  }).index("by_owner_and_updated", ["ownerId", "updatedAt"]),
});
