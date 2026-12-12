import { mutation } from "./_generated/server";

/**
 * The server's clock, so countdowns on phones and the TV agree with the
 * deadlines the server enforces. A mutation, not a query: queries are cached,
 * so they would hand back an old time.
 */
export const now = mutation({
  args: {},
  handler: async () => Date.now(),
});
