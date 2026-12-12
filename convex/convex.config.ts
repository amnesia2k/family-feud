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
  },
});

// Who is connected to a room (team phones, the TV), without a database
// write per second: see convex/presence.ts.
app.use(presence);

export default app;
