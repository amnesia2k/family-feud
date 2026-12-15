import { z } from "zod";
import { passwordProblem } from "@/features/auth/password-rules.ts";

// Field rules shared by the auth and account forms. Messages read as the
// toast a host sees ("Enter your first name").

/** A required text field, trimmed. `what` finishes "Enter …". */
export const filled = (what: string) => z.string().trim().min(1, `Enter ${what}`);

/** A required password, never trimmed (spaces may be part of it). */
export const passwordEntered = (what: string) => z.string().min(1, `Enter ${what}`);

/** The code Clerk emails. */
export const emailCode = filled("the code from your email");

/** A new password and its confirmation: the policy first, then the match. */
export const newPasswordFields = {
  password: z.string(),
  confirm: z.string(),
};

/** Adds the new-password checks to an object schema that has `password` and `confirm`. */
export function checkNewPassword(value: { password: string; confirm: string }, ctx: z.RefinementCtx) {
  const problem = passwordProblem(value.password);
  if (problem) {
    ctx.addIssue({ code: "custom", path: ["password"], message: `Password isn't strong enough\n${problem}` });
    return;
  }
  if (value.password !== value.confirm) {
    ctx.addIssue({ code: "custom", path: ["confirm"], message: "Passwords don't match\nType the same password in both boxes." });
  }
}
