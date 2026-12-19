import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";
import { parseEnv, serverEnvSchema } from "./src/config/env-schema.ts";

// Fail fast: dev, build and start all stop here with a list of bad keys
// instead of booting an app that breaks on the first page view.
parseEnv(serverEnvSchema, process.env);

// Phones open the dev server at this laptop's network address (the QR code
// points there) or through a tunnel. Next.js dev blocks its scripts for
// unlisted origins, which would leave phones on a page that never hydrates.
const lanAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((ni) => ni && ni.family === "IPv4" && !ni.internal)
  .map((ni) => ni!.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: [...lanAddresses, "*.trycloudflare.com", "*.ngrok-free.app", "*.ngrok.app", "*.ngrok.io", "*.loca.lt"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
