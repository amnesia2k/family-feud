import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { lookValidator } from "./model/look";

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
    /** The event this game is part of. Missing on rooms made before events existed. */
    eventId: v.optional(v.id("events")),
    state: v.any(),
    revision: v.number(),
    updatedAt: v.number(),
    /** The pack the game was made from (a built-in ID or a packs row ID). Missing on rooms before Dec 2026. */
    packId: v.optional(v.string()),
    /** When the game left its lobby, and when it reached its end screen (the plugin's summary phase). For the admin dashboard. */
    startedAt: v.optional(v.number()),
    endedAt: v.optional(v.number()),
  })
    .index("by_code", ["code"])
    .index("by_owner_and_updated", ["ownerId", "updatedAt"])
    .index("by_event", ["eventId"])
    // "Rooms in play right now" reads only recent rows, however many old rooms exist.
    .index("by_updated", ["updatedAt"]),

  /**
   * An occasion a host runs games at (a wedding, a birthday, Friday's office
   * party). Every new room belongs to one; a room started on its own gets an
   * event of its own. An Event Mode event (made from the Events page) also
   * has a `code`: guests join the whole night once with it, the TV follows
   * `screen`, and finished games add to one leaderboard.
   */
  events: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    createdAt: v.number(),
    /** Last time a game was added, for "recent events" lists. */
    updatedAt: v.number(),
    /** Event Mode only: the join code, unique across rooms and events. */
    code: v.optional(v.string()),
    /** Event Mode only: what the TV shows between and during games. */
    screen: v.optional(v.union(v.literal("welcome"), v.literal("game"), v.literal("break"), v.literal("results"))),
    /** Event Mode only: the game on now (or last), which guests' phones follow. */
    currentRoomId: v.optional(v.id("rooms")),
    /** Event Mode only: the night's games in running order. Older events have none: their games run in the order they were made. */
    lineup: v.optional(v.array(v.id("rooms"))),
    /** Event Mode only: when the host started the night (the first game went on). */
    startedAt: v.optional(v.number()),
    /** Event Mode only: when the host ended it. No new guests or games after that; the TV shows the results. */
    endedAt: v.optional(v.number()),
  })
    .index("by_owner_and_updated", ["ownerId", "updatedAt"])
    .index("by_code", ["code"]),

  /**
   * A guest at an Event Mode event: joined once with the event code, plays
   * every game of the night under one name. Only the SHA-256 of the phone's
   * token is stored; the same hash goes on the guest's participant row in
   * each game, so one token works everywhere.
   */
  eventGuests: defineTable({
    eventId: v.id("events"),
    tokenHash: v.string(),
    name: v.string(),
    avatar: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_event_and_token", ["eventId", "tokenHash"]),

  /**
   * A phone in a room: a guest who joined with the room code. Only the
   * SHA-256 of the phone's random token is stored, so a database read cannot
   * be replayed as a phone. In seat-based games (Survey Says) `seat` is the
   * team seat it holds; in player games it is unset and the participant is
   * the player.
   */
  participants: defineTable({
    roomId: v.id("rooms"),
    tokenHash: v.string(),
    name: v.string(),
    avatar: v.optional(v.string()),
    seat: v.optional(v.string()),
    /** The event guest this phone is, when it joined through Event Mode. */
    guestId: v.optional(v.id("eventGuests")),
    createdAt: v.number(),
  })
    .index("by_room_and_token", ["roomId", "tokenHash"])
    .index("by_room_and_seat", ["roomId", "seat"]),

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
  })
    .index("by_owner_and_updated", ["ownerId", "updatedAt"])
    // A game's pack list. Rows without a gameId (pre-M3) match `gameId: undefined`.
    .index("by_owner_game_and_updated", ["ownerId", "gameId", "updatedAt"]),

  /**
   * Every picture a host was allowed to upload to the image store. The
   * hourly collector (`media.collect`) deletes the ones no pack or recent
   * room uses, so the image host's free tier never fills with orphans.
   */
  images: defineTable({
    publicId: v.string(),
    /** Who uploaded it. May point at a deleted user: their pictures are then collected too. */
    ownerId: v.id("users"),
    createdAt: v.number(),
    /** When the collector last found it in use (starts at `createdAt`). It looks again a grace period later. */
    checkedAt: v.number(),
  })
    .index("by_checked", ["checkedAt"])
    .index("by_owner_and_created", ["ownerId", "createdAt"]),

  /**
   * Daily counters for the admin dashboard (docs/admin-plan.md), kept for
   * things the other tables can't answer later: rooms and accounts are
   * deleted with their owner, and a join page that was opened but never used
   * leaves no row. Each counter is split over a few shards so a crowd joining
   * at once doesn't contend on one document. Anonymous: names and days only.
   */
  metrics: defineTable({
    /** What was counted, e.g. "guests.joined" or "rooms.created.quiz-race". */
    name: v.string(),
    /** The UTC day, YYYY-MM-DD. */
    day: v.string(),
    shard: v.number(),
    count: v.number(),
  }).index("by_name_day_shard", ["name", "day", "shard"]),

  /** Every opening of the admin dashboard: who and when, so a visit nobody expected shows up. */
  adminVisits: defineTable({
    clerkId: v.string(),
    at: v.number(),
  }).index("by_at", ["at"]),
});
