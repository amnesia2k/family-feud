import type { AuthConfig } from "convex/server";
import { env } from "./_generated/server";

// Convex accepts a Clerk session token only when its issuer is our Clerk
// instance and its audience is "convex" (the `aud` claim set on the Clerk
// instance's session token).
export default {
  providers: [
    {
      domain: env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
