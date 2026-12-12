import { v } from "convex/values";

export const teamArg = v.union(v.literal("A"), v.literal("B"));

/**
 * A client-made random ID sent with each command so a retried command runs
 * once. Its length is checked in the handler (validators can't).
 */
export const actionIdArg = v.string();

/** Length the client's action IDs must have (src/lib/client.ts makes 24 hex chars). */
export const ACTION_ID_LENGTH = { min: 8, max: 64 } as const;

/** Reject action IDs too short to be unique or long enough to bloat the table. */
export function isValidActionId(id: string): boolean {
  return id.length >= ACTION_ID_LENGTH.min && id.length <= ACTION_ID_LENGTH.max;
}
