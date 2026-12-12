import { isClerkAPIResponseError, isReverificationCancelledError } from "@clerk/nextjs/errors";

/**
 * A readable message from a Clerk error: one thrown by a user or session
 * method, or the `error` a sign-in or sign-up hook call returns.
 */
export function clerkMessage(error: unknown, fallback: string): string {
  if (isClerkAPIResponseError(error)) {
    const first = error.errors[0];
    return first?.longMessage ?? first?.message ?? fallback;
  }
  if (error && typeof error === "object") {
    const e = error as { longMessage?: unknown; message?: unknown };
    if (typeof e.longMessage === "string" && e.longMessage) return e.longMessage;
    if (typeof e.message === "string" && e.message) return e.message;
  }
  return fallback;
}

/** The host closed the "confirm it's you" dialog: not an error worth showing. */
export function wasCancelled(error: unknown): boolean {
  return isReverificationCancelledError(error);
}
