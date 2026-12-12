import { defineConfig } from "vitest/config";

// Convex function tests run in the edge runtime that matches Convex's own.
// The older engine and server tests still run under `node --test` until they
// move to Vitest (see docs/TODO.md, "Move tests to Vitest").
export default defineConfig({
  test: {
    include: ["convex/**/*.test.ts"],
    environment: "edge-runtime",
    server: { deps: { inline: ["convex-test"] } },
  },
});
