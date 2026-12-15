import { parseEnv, publicEnvSchema } from "./env-schema.ts";

// Next.js inlines NEXT_PUBLIC_* only where the code spells the full name, so
// each key is read by name here rather than passing process.env whole.
/** The browser-safe config, checked once when this module loads. */
export const publicEnv = parseEnv(publicEnvSchema, {
  NEXT_PUBLIC_CONVEX_URL: process.env.NEXT_PUBLIC_CONVEX_URL,
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
});
