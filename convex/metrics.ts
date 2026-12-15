import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { countEvent } from "./model/metrics";
import { getRoomByCode } from "./model/rooms";

/**
 * A phone opened a real room's join page (scanned the QR code or typed the
 * code). Compared with `guests.joined`, it shows how many people get stuck
 * between the two. Public and unauthenticated, like the join page itself;
 * only codes of rooms that exist are counted, and the phone sends it once
 * per code per browser session.
 */
export const joinOpened = mutation({
  args: { code: v.string() },
  returns: v.null(),
  handler: async (ctx, { code }) => {
    const room = await getRoomByCode(ctx, code);
    if (room) await countEvent(ctx, "join.opened");
    return null;
  },
});
