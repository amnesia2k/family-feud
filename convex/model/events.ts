import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { ErrorCode, fail } from "./errors";

/** Longest event name, so lists and the TV header never overflow. */
export const EVENT_NAME_MAX = 60;

/**
 * The event a new room joins: the host's own event when one is named,
 * otherwise a fresh one named after the game and today's date ("Survey
 * Says · 12 Dec"). Someone else's event reads as "not found".
 */
export async function eventForNewRoom(
  ctx: MutationCtx,
  ownerId: Id<"users">,
  gameName: string,
  opts: { eventId?: Id<"events">; timeZone?: string; now: number },
): Promise<Id<"events">> {
  if (opts.eventId) {
    const event = await ctx.db.get(opts.eventId);
    if (!event || event.ownerId !== ownerId) fail(ErrorCode.eventNotFound, "Event not found.");
    await ctx.db.patch(event._id, { updatedAt: opts.now });
    return event._id;
  }
  const name = `${gameName} · ${dayLabel(opts.now, opts.timeZone)}`.slice(0, EVENT_NAME_MAX);
  return ctx.db.insert("events", { ownerId, name, createdAt: opts.now, updatedAt: opts.now });
}

/**
 * "12 Dec" in the host's time zone, so a game started at 00:30 in Lagos is
 * dated that day. The browser sends its zone; a missing or unknown zone
 * falls back to UTC rather than failing the room.
 */
export function dayLabel(now: number, timeZone?: string): string {
  const format = (tz: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: tz }).format(now);
  try {
    return format(timeZone ?? "UTC");
  } catch {
    return format("UTC");
  }
}
