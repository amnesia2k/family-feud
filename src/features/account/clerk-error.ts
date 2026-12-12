import { isClerkAPIResponseError, isReverificationCancelledError } from "@clerk/nextjs/errors";

/**
 * A readable message from an error thrown by a Clerk user or session method.
 * (The sign-in and sign-up hooks report errors as data instead; these older
 * resource methods throw.)
 */
export function clerkMessage(error: unknown, fallback: string): string {
  if (isClerkAPIResponseError(error)) {
    const first = error.errors[0];
    return first?.longMessage ?? first?.message ?? fallback;
  }
  return fallback;
}

/** The host closed the "confirm it's you" dialog: not an error worth showing. */
export function wasCancelled(error: unknown): boolean {
  return isReverificationCancelledError(error);
}
