import { defineApp } from "convex/server";
import { v } from "convex/values";

// Declaring env vars here makes a deploy fail early when one is missing,
// instead of every signed-in request failing at runtime.
const app = defineApp({
  env: {
    // Clerk's Frontend API URL for this deployment's Clerk instance
    // (dev: https://<name>.clerk.accounts.dev). Set in the Convex dashboard.
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
  },
});

export default app;
