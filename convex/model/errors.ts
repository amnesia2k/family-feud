import { ConvexError } from "convex/values";

/**
 * Numeric error codes, grouped as in the playbook: 1xxx auth, 2xxx validation,
 * 3xxx resource, 8xxx idempotency, 9xxx system. Clients branch on `code`,
 * never on the message text.
 */
export const ErrorCode = {
  notSignedIn: 1001,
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
