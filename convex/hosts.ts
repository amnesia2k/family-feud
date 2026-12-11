import { query } from "./_generated/server";

/**
 * Who is signed in, as Convex sees it, or null for a guest. The UI uses it to
 * confirm the Clerk token reached Convex; host-only functions use
 * `requireHost` from model/auth instead.
 */
export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) return null;
    return {
      clerkUserId: identity.subject,
      name: identity.name ?? null,
      email: identity.email ?? null,
    };
  },
});
