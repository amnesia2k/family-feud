/// <reference types="vite/client" />
import presenceTest from "@convex-dev/presence/test";
import { convexTest } from "convex-test";
import schema from "./schema";

/**
 * Every Convex module, for convex-test to load. This file is named with two
 * dots so `convex deploy` skips it, like *.test.ts.
 */
export const modules = import.meta.glob(["./**/*.*s", "!./**/*.test.ts"]);

/** A fresh in-memory backend with the presence component mounted. */
export function newBackend() {
  const t = convexTest(schema, modules);
  presenceTest.register(t);
  return t;
}

/** A signed-in host, as Clerk's token would present them to Convex. */
export function asHost(t: ReturnType<typeof newBackend>, subject = "host-1") {
  return t.withIdentity({ subject, tokenIdentifier: `https://clerk.test|${subject}`, name: "Test Host" });
}
