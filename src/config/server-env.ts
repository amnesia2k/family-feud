import "server-only";
import { parseEnv, serverEnvSchema } from "./env-schema.ts";

/** The server's config, checked once when this module loads. The only place server code reads process.env. */
export const serverEnv = parseEnv(serverEnvSchema, process.env);

/** A production build (next build / next start), as opposed to next dev. */
export const isProduction = process.env.NODE_ENV === "production";
