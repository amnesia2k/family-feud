import presence from "@convex-dev/presence/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

// Declaring env vars here makes a deploy fail early when one is missing,
// instead of every signed-in request failing at runtime.
const app = defineApp({
  env: {
    // Clerk's Frontend API URL for this deployment's Clerk instance
    // (dev: https://<name>.clerk.accounts.dev). Set in the Convex dashboard.
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    // Signing secret (whsec_...) of the Clerk webhook endpoint that keeps the
    // users table in sync (convex/http.ts). Set with `convex env set`.
    CLERK_WEBHOOK_SECRET: v.string(),
    // Cloudinary, the picture store (convex/model/cloudinary.ts). Optional:
    // without all three, picture uploads say "not set up" and the rest works.
    CLOUDINARY_CLOUD_NAME: v.optional(v.string()),
    CLOUDINARY_API_KEY: v.optional(v.string()),
    CLOUDINARY_API_SECRET: v.optional(v.string()),
    // "1" lets rooms use dev-only test games (Quick Poll). Set on dev only, never prod.
    PARTYDECK_DEV_GAMES: v.optional(v.literal("1")),
    // Clerk user IDs (user_...) allowed into the admin dashboard, comma-separated.
    // Unset means no one: every admin function refuses. See docs/admin-plan.md.
    PARTYDECK_ADMIN_CLERK_IDS: v.optional(v.string()),
  },
});

// Who is connected to a room (team phones, the TV), without a database
// write per second: see convex/presence.ts.
app.use(presence);

export default app;
