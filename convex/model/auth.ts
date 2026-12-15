import type { UserIdentity } from "convex/server";
import { parseAdminIds } from "../../src/features/admin/admin-route.ts";
import { env, type QueryCtx } from "../_generated/server";
import { ErrorCode, fail } from "./errors";

/**
 * The signed-in host, from the Clerk token Convex has already verified.
 * Mutations and actions pass their ctx too: they share `auth` with queries.
 */
/**
 * The signed-in admin, or a refusal. The list lives in the deployment's env
 * (PARTYDECK_ADMIN_CLERK_IDS), so dev and prod keep their own and changing it
 * needs no deploy. The refusal says no more than "not found" on purpose.
 */
export async function requireAdmin(ctx: Pick<QueryCtx, "auth">): Promise<UserIdentity> {
  const identity = await requireHost(ctx);
  if (!parseAdminIds(env.PARTYDECK_ADMIN_CLERK_IDS).has(identity.subject)) fail(ErrorCode.notAdmin, "Not found.");
  return identity;
}

export async function requireHost(ctx: Pick<QueryCtx, "auth">): Promise<UserIdentity> {
  const identity = await ctx.auth.getUserIdentity();
  if (identity === null) fail(ErrorCode.notSignedIn, "Sign in to continue.");
  return identity;
}
