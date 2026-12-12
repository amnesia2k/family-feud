import { ConvexError } from "convex/values";
import type { Ack } from "@/games/survey-says/protocol.ts";

/**
 * Await a game mutation and always come back with an Ack, so screens handle
 * one shape: game-rule rejections arrive as `{ ok: false }` already, and
 * thrown errors (not your room, offline too long) are folded in here.
 */
export async function toAck(call: Promise<Ack>): Promise<Ack> {
  try {
    return await call;
  } catch (e) {
    if (e instanceof ConvexError) {
      const data = e.data as { message?: string } | undefined;
      return { ok: false, error: data?.message ?? "Not allowed.", code: "forbidden" };
    }
    return { ok: false, error: "No response from the server. Check the connection.", code: "server" };
  }
}

/** The message to show for a failed Convex call: our ConvexError text, or a fallback. */
export function errorMessage(e: unknown, fallback: string): string {
  if (e instanceof ConvexError) {
    const data = e.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  return fallback;
}
