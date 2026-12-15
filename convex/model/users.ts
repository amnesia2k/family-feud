import type { UserIdentity } from "convex/server";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { requireHost } from "./auth";
import { countEvent } from "./metrics";

export type UserDoc = Doc<"users">;

/** The profile fields we copy from Clerk. Absent means unknown, not empty. */
export type UserProfile = Pick<UserDoc, "firstName" | "lastName" | "username" | "email" | "imageUrl">;

export async function userByClerkId(ctx: QueryCtx, clerkId: string): Promise<UserDoc | null> {
  return await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
    .unique();
}

/** The signed-in host's row, or null when signed out or not created yet. */
export async function currentUser(ctx: QueryCtx): Promise<UserDoc | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (identity === null) return null;
  return await userByClerkId(ctx, identity.subject);
}

/**
 * The signed-in host's row, created from the token if Clerk's webhook has not
 * delivered it yet. Mutations are serialised, so this and the webhook can
 * never both insert a row for the same person.
 */
export async function ensureUser(ctx: MutationCtx): Promise<UserDoc> {
  const identity = await requireHost(ctx);
  const existing = await userByClerkId(ctx, identity.subject);
  if (existing) return existing;
  const id = await ctx.db.insert("users", { clerkId: identity.subject, ...profileFromToken(identity) });
  await countEvent(ctx, "accounts.created");
  return (await ctx.db.get(id))!;
}

/** Create or refresh a host's row from Clerk's copy of their profile. */
export async function upsertUser(ctx: MutationCtx, clerkId: string, profile: UserProfile): Promise<void> {
  const existing = await userByClerkId(ctx, clerkId);
  // Replace, so fields Clerk no longer has are cleared; the look is ours, not
  // Clerk's, so it carries over.
  if (existing) await ctx.db.replace(existing._id, { clerkId, ...profile, ...(existing.look ? { look: existing.look } : {}) });
  else {
    await ctx.db.insert("users", { clerkId, ...profile });
    await countEvent(ctx, "accounts.created");
  }
}

/**
 * Whatever profile claims the session token carries. Clerk's default token
 * has few of them, so the webhook fills in the rest moments later.
 */
function profileFromToken(identity: UserIdentity): UserProfile {
  return dropEmpty({
    firstName: identity.givenName,
    lastName: identity.familyName,
    username: identity.nickname,
    email: identity.email,
    imageUrl: identity.pictureUrl,
  });
}

/** Leave out blank fields, so "unknown" is stored as absent, never as "". */
export function dropEmpty(profile: { [K in keyof UserProfile]?: string | null }): UserProfile {
  const out: UserProfile = {};
  for (const [key, value] of Object.entries(profile)) {
    if (typeof value === "string" && value.trim() !== "") out[key as keyof UserProfile] = value;
  }
  return out;
}
