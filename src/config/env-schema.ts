import { z } from "zod";

// Every env key the Next.js app reads, checked in one place. next.config.ts
// runs `parseEnv(serverEnvSchema, process.env)` when dev, build or start
// boots, so a missing or mistyped key stops the app with a list of what's
// wrong instead of failing later on a guest's phone. Convex's own keys are
// declared in convex/convex.config.ts, which checks them on every deploy.

/** Values left over from a template, which would otherwise pass as "set". */
const PLACEHOLDER = /^(replace-me|changeme|todo|x{3,}|<[^>]*>)$/i;

/** An unset key and an empty `KEY=` line mean the same thing. */
const blankToUndefined = (value: unknown) => (value === "" ? undefined : value);

const realValue = z.string().refine((value) => !PLACEHOLDER.test(value), "is still a placeholder");

const httpUrl = realValue.pipe(z.url({ protocol: /^https?$/, error: "must be an http(s) URL" }));

const optionalHttpUrl = z.preprocess(blankToUndefined, httpUrl.optional());

/** Keys the browser bundle needs. Public by design: never put a secret in one. */
export const publicEnvSchema = z.object({
  NEXT_PUBLIC_CONVEX_URL: httpUrl,
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: realValue.regex(/^pk_(test|live)_/, "must start with pk_test_ or pk_live_"),
});

/**
 * Settings server code reads while it serves requests (proxy.ts, QR links,
 * site links). All optional. Kept apart from the required keys because on
 * Vercel some of those exist only during the build (`convex deploy` injects
 * NEXT_PUBLIC_CONVEX_URL), so checking them per request failed every page.
 */
export const serverSettingsSchema = z.object({
  /** Address phones open (QR codes). Unset in dev: the laptop's Wi-Fi address is used. */
  PUBLIC_URL: optionalHttpUrl,
  /** Address for canonical links and share images. Falls back to PUBLIC_URL. */
  SITE_URL: optionalHttpUrl,
  /** "1" serves /dev and /fixtures on a production build (preview deploys only). */
  SHOW_DEV_ROUTES: z.preprocess(blankToUndefined, z.literal("1", { error: 'must be "1" or unset' }).optional()),
  /**
   * The admin dashboard's secret address, e.g. /ops-k3v9q2m8x7w4. Long and
   * random so it can't be guessed; change it to move the page. Unset turns
   * the dashboard off. See docs/admin-plan.md.
   */
  PARTYDECK_ADMIN_PATH: z.preprocess(
    blankToUndefined,
    realValue.regex(/^\/[a-z0-9-]{16,64}$/, "must be / then 16 to 64 lowercase letters, digits or hyphens").optional(),
  ),
  /** Clerk user IDs allowed in, comma-separated. The same list goes in Convex's env. */
  PARTYDECK_ADMIN_CLERK_IDS: z.preprocess(
    blankToUndefined,
    realValue.regex(/^\s*user_\w+\s*(,\s*user_\w+\s*)*$/, "must be Clerk user IDs (user_...) separated by commas").optional(),
  ),
});

/** Everything the server reads, public keys included: checked once when dev, build or start boots. */
export const serverEnvSchema = publicEnvSchema.extend({
  CLERK_SECRET_KEY: realValue.regex(/^sk_(test|live)_/, "must start with sk_test_ or sk_live_"),
  ...serverSettingsSchema.shape,
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Parses env against a schema, or throws one error listing every bad key.
 * The message names keys and rules only, never values, so a secret can't
 * end up in a build log.
 */
export function parseEnv<S extends z.ZodType>(schema: S, source: Record<string, string | undefined>): z.infer<S> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  const problems = result.error.issues.map((issue) => `  - ${issue.path.join(".")}: ${issue.code === "invalid_type" ? "is not set" : issue.message}`);
  throw new Error(`Environment is not set up correctly:\n${problems.join("\n")}\nSee .env.example for what each key is.`);
}
