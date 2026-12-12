import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { env, httpAction } from "./_generated/server";
import { readClerkWebhook } from "./model/webhooks";

const http = httpRouter();

/**
 * Clerk calls this when a host signs up, edits their profile or deletes their
 * account (dashboard: Configure > Webhooks). Served at
 * https://<deployment>.convex.site/clerk-users-webhook.
 */
http.route({
  path: "/clerk-users-webhook",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const event = await readClerkWebhook(req, env.CLERK_WEBHOOK_SECRET);
    if (event === "invalid") return new Response("Invalid signature", { status: 400 });
    // A 200 for events we don't follow, or Clerk keeps retrying them.
    if (event === "ignored") return new Response(null, { status: 200 });

    if (event.type === "user.upserted") {
      await ctx.runMutation(internal.users.upsertFromClerk, { clerkId: event.clerkId, profile: event.profile });
    } else {
      await ctx.runMutation(internal.users.removeFromClerk, { clerkId: event.clerkId });
    }
    return new Response(null, { status: 200 });
  }),
});

export default http;
