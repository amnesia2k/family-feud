import assert from "node:assert/strict";
import { test } from "node:test";
import { parseEnv, serverEnvSchema, serverSettingsSchema } from "./env-schema.ts";

const GOOD = {
  NEXT_PUBLIC_CONVEX_URL: "https://wonderful-eagle-251.eu-west-1.convex.cloud",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_abc",
  CLERK_SECRET_KEY: "sk_test_abc",
};

test("accepts a complete env and treats empty optional keys as unset", () => {
  const env = parseEnv(serverEnvSchema, { ...GOOD, PUBLIC_URL: "", SITE_URL: "https://party-game.edumatrix.xyz" });
  assert.equal(env.PUBLIC_URL, undefined);
  assert.equal(env.SITE_URL, "https://party-game.edumatrix.xyz");
});

test("lists every problem at once, by key", () => {
  assert.throws(
    () => parseEnv(serverEnvSchema, { NEXT_PUBLIC_CONVEX_URL: "not a url", CLERK_SECRET_KEY: "replace-me" }),
    (err: Error) =>
      /NEXT_PUBLIC_CONVEX_URL: must be an http\(s\) URL/.test(err.message) &&
      /NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: is not set/.test(err.message) &&
      /CLERK_SECRET_KEY: is still a placeholder/.test(err.message),
  );
});

test("never echoes a value, so secrets stay out of build logs", () => {
  assert.throws(
    () => parseEnv(serverEnvSchema, { ...GOOD, CLERK_SECRET_KEY: "sk_wrong_SUPERSECRET" }),
    (err: Error) => !err.message.includes("SUPERSECRET"),
  );
});

test("dev routes switch is only ever \"1\"", () => {
  assert.throws(() => parseEnv(serverEnvSchema, { ...GOOD, SHOW_DEV_ROUTES: "true" }), /SHOW_DEV_ROUTES/);
});

test("the admin path must be long and plain, and the admin list must be Clerk user IDs", () => {
  const env = parseEnv(serverEnvSchema, { ...GOOD, PARTYDECK_ADMIN_PATH: "/ops-k3v9q2m8x7w4", PARTYDECK_ADMIN_CLERK_IDS: "user_abc, user_def" });
  assert.equal(env.PARTYDECK_ADMIN_PATH, "/ops-k3v9q2m8x7w4");
  assert.throws(() => parseEnv(serverEnvSchema, { ...GOOD, PARTYDECK_ADMIN_PATH: "/admin" }), /PARTYDECK_ADMIN_PATH/);
  assert.throws(() => parseEnv(serverEnvSchema, { ...GOOD, PARTYDECK_ADMIN_CLERK_IDS: "someone@example.com" }), /PARTYDECK_ADMIN_CLERK_IDS/);
});

test("request-time settings parse without the build-only keys (Vercel has no Convex URL at runtime)", () => {
  assert.deepEqual(parseEnv(serverSettingsSchema, { PATH: "/usr/bin" }), {});
});
