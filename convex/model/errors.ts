import { ConvexError } from "convex/values";

/**
 * Numeric error codes, grouped as in the playbook: 1xxx auth, 2xxx validation,
 * 3xxx resource, 8xxx idempotency, 9xxx system. Clients branch on `code`,
 * never on the message text.
 *
 * Game-rule rejections (stale stage, buzzers locked, ...) are not errors: the
 * command functions return them as an Ack with the engine's string code,
 * because the host console expects them in normal play.
 */
export const ErrorCode = {
  notSignedIn: 1001,
  notRoomHost: 1003,
  notTeamPhone: 1004,
  notAdmin: 1005,
  invalidInput: 2001,
  tooManyUploads: 2002,
  roomNotFound: 3001,
  packNotFound: 3002,
  packReadOnly: 3003,
  eventNotFound: 3004,
  imagesNotConfigured: 9002,
  roomCodesExhausted: 9001,
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/** The data every expected failure carries to the client. */
export type AppErrorData = {
  code: ErrorCode;
  message: string;
};

/** Throw an expected failure that the client can handle by its code. */
export function fail(code: ErrorCode, message: string): never {
  throw new ConvexError<AppErrorData>({ code, message });
}
