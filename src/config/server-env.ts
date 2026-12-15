import "server-only";
import { parseEnv, serverSettingsSchema } from "./env-schema.ts";

/**
 * The server's optional settings, checked when this module loads. The only
 * place server code reads process.env. Required keys (Clerk, Convex) are
 * checked by next.config.ts at boot instead: on Vercel some exist only at
 * build time, so requiring them here would fail every request.
 */
export const serverEnv = parseEnv(serverSettingsSchema, process.env);

/** A production build (next build / next start), as opposed to next dev. */
export const isProduction = process.env.NODE_ENV === "production";
