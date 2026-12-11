import type { UserIdentity } from "convex/server";
import type { QueryCtx } from "../_generated/server";
import { ErrorCode, fail } from "./errors";

/**
 * The signed-in host, from the Clerk token Convex has already verified.
 * Mutations and actions pass their ctx too: they share `auth` with queries.
 */
export async function requireHost(ctx: Pick<QueryCtx, "auth">): Promise<UserIdentity> {
  const identity = await ctx.auth.getUserIdentity();
  if (identity === null) fail(ErrorCode.notSignedIn, "Sign in to continue.");
  return identity;
}
