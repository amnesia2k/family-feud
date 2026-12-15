import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, internalAction, internalMutation, internalQuery, query, type QueryCtx } from "./_generated/server";
import { requireHost } from "./model/auth";
import { ErrorCode, fail } from "./model/errors";
import { imageStore } from "./model/images";
import { ensureUser } from "./model/users";

// Pictures for packs. Hosts upload straight to the image store with a signed
// permission from here; every screen turns image IDs into URLs with the
// template from `config`.
//
// The image host's free tier is small, so nothing is left there unused. Every
// signed upload is recorded in `images` first, under a public ID we pick, and
// an hourly job (`collect`) deletes the pictures no pack and no recent room
// mentions any more: removed from a question, in a deleted pack, uploaded and
// never saved, or left by a deleted account.

/** How long a new or still-used picture is left alone before (re)checking: covers an editor left open with unsaved pictures. */
const GRACE_MS = 2 * 24 * 60 * 60 * 1000;
/** Rooms touched this recently still count as using their pictures (a game in play keeps a copy of its pack). */
const RECENT_ROOM_MS = 2 * 24 * 60 * 60 * 1000;
/** Pictures checked per run, to keep each query well inside Convex's read limits. */
const COLLECT_BATCH = 50;
/** Back-to-back runs one cron tick may chain when there's a backlog. */
const MAX_ROUNDS = 10;
/** Uploads one host may start per hour: plenty for building packs, too few to flood the free tier. */
const UPLOADS_PER_HOUR = 120;
const HOUR_MS = 60 * 60 * 1000;
/** Upper bounds on what one usage check reads per owner. */
const MAX_PACKS_SCANNED = 500;
const MAX_ROOMS_SCANNED = 50;
/** Random part of a public ID: 24 characters of a-z0-9, about 124 bits, so one ID never appears inside another. */
const ID_LENGTH = 24;
const ID_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** How screens build picture URLs; null when this deployment has no image store. Public: it holds no secret. */
export const config = query({
  args: {},
  returns: v.union(v.null(), v.object({ urlTemplate: v.string() })),
  handler: async () => {
    const store = imageStore();
    return store ? { urlTemplate: store.urlTemplate() } : null;
  },
});

/** A signed, single-picture upload for a signed-in host. */
export const signUpload = action({
  args: {},
  returns: v.object({ url: v.string(), fields: v.record(v.string(), v.string()), fileField: v.string() }),
  handler: async (ctx) => {
    await requireHost(ctx);
    const store = imageStore();
    if (!store) fail(ErrorCode.imagesNotConfigured, "Picture uploads aren't set up on this server yet.");
    const publicId = newPublicId();
    // Recorded before the browser gets permission, so no picture can reach the image host unrecorded.
    await ctx.runMutation(internal.media.recordUpload, { publicId });
    return store.signUpload(Date.now(), publicId);
  },
});

export const recordUpload = internalMutation({
  args: { publicId: v.string() },
  returns: v.null(),
  handler: async (ctx, { publicId }) => {
    const user = await ensureUser(ctx);
    const now = Date.now();
    const lastHour = await ctx.db
      .query("images")
      .withIndex("by_owner_and_created", (q) => q.eq("ownerId", user._id).gt("createdAt", now - HOUR_MS))
      .take(UPLOADS_PER_HOUR);
    if (lastHour.length >= UPLOADS_PER_HOUR) fail(ErrorCode.tooManyUploads, "That's a lot of pictures in one go. Try again in a little while.");
    await ctx.db.insert("images", { publicId, ownerId: user._id, createdAt: now, checkedAt: now });
    return null;
  },
});

/** Finds pictures due a check and whether each is still in use. */
export const dueImages = internalQuery({
  args: { now: v.number() },
  returns: v.array(v.object({ id: v.id("images"), publicId: v.string(), inUse: v.boolean() })),
  handler: async (ctx, { now }) => {
    const due = await ctx.db
      .query("images")
      .withIndex("by_checked", (q) => q.lt("checkedAt", now - GRACE_MS))
      .take(COLLECT_BATCH);
    const texts = new Map<Id<"users">, string>();
    const result = [];
    for (const image of due) {
      let text = texts.get(image.ownerId);
      if (text === undefined) {
        text = await ownerText(ctx, image.ownerId, now);
        texts.set(image.ownerId, text);
      }
      // A substring check: the image host may have stored it with its folder in front.
      result.push({ id: image._id, publicId: image.publicId, inUse: text.includes(image.publicId) });
    }
    return result;
  },
});

/**
 * Everything of an owner's that can mention a picture, as one string: their
 * packs and the state of their recent rooms. A deleted account has none, so
 * its pictures are all collected.
 */
async function ownerText(ctx: QueryCtx, ownerId: Id<"users">, now: number): Promise<string> {
  const packs = await ctx.db
    .query("packs")
    .withIndex("by_owner_and_updated", (q) => q.eq("ownerId", ownerId))
    .take(MAX_PACKS_SCANNED);
  const rooms = await ctx.db
    .query("rooms")
    .withIndex("by_owner_and_updated", (q) => q.eq("ownerId", ownerId).gt("updatedAt", now - RECENT_ROOM_MS))
    .take(MAX_ROOMS_SCANNED);
  return JSON.stringify([packs.map((p) => p.data), rooms.map((r) => r.state)]);
}

/** Forgets deleted pictures and pushes the next check of the rest a grace period out. */
export const settle = internalMutation({
  args: { gone: v.array(v.id("images")), kept: v.array(v.id("images")), now: v.number() },
  returns: v.null(),
  handler: async (ctx, { gone, kept, now }) => {
    for (const id of gone) {
      if (await ctx.db.get(id)) await ctx.db.delete(id);
    }
    for (const id of kept) {
      if (await ctx.db.get(id)) await ctx.db.patch(id, { checkedAt: now });
    }
    return null;
  },
});

/** The hourly clean-up: deletes unused pictures from the image host, then their records. */
export const collect = internalAction({
  args: { round: v.optional(v.number()) },
  returns: v.null(),
  handler: async (ctx, { round = 1 }) => {
    const store = imageStore();
    if (!store) return null;
    const now = Date.now();
    const due = await ctx.runQuery(internal.media.dueImages, { now });
    const unused = due.filter((d) => !d.inUse);
    // If the host can't be reached this throws: nothing is forgotten and the next run retries.
    const deleted = new Set(unused.length > 0 ? await store.deleteImages(unused.map((d) => d.publicId)) : []);
    const gone = due.filter((d) => !d.inUse && deleted.has(d.publicId)).map((d) => d.id);
    // Pictures in use, and any the host wouldn't delete this time, are looked at again a grace period later.
    const kept = due.filter((d) => !gone.includes(d.id)).map((d) => d.id);
    await ctx.runMutation(internal.media.settle, { gone, kept, now });
    if (due.length === COLLECT_BATCH && round < MAX_ROUNDS) {
      await ctx.scheduler.runAfter(0, internal.media.collect, { round: round + 1 });
    }
    return null;
  },
});

/** A fresh public ID, e.g. `pd_k3j9...`: random so it can't be guessed and never collides. */
function newPublicId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ID_LENGTH));
  // `% 36` is very slightly uneven over 256 byte values; harmless for an ID that only needs to be unique.
  return `pd_${[...bytes].map((b) => ID_ALPHABET[b % ID_ALPHABET.length]).join("")}`;
}
