import { z } from "zod";
import { checkNewPassword, emailCode, filled, newPasswordFields, passwordEntered } from "@/features/forms/rules.ts";

/** Sign in with email or username and password. */
export const signInSchema = z.object({
  identifier: filled("your email or username"),
  password: passwordEntered("your password"),
});

/** Any "enter the code we emailed" step. */
export const codeSchema = z.object({ code: emailCode });

const nameFields = {
  firstName: filled("your first name").max(50, "First name is too long"),
  lastName: filled("your last name").max(50, "Last name is too long"),
};
const username = filled("a username");

/** Create a host account. */
export const signUpSchema = z
  .object({ ...nameFields, username, email: filled("your email"), ...newPasswordFields })
  .superRefine(checkNewPassword);

/** What a Google sign-up still owes us: a username, and the name if Google didn't send it. */
export const missingDetailsSchema = (needsName: boolean) =>
  z.object({
    firstName: needsName ? nameFields.firstName : z.string(),
    lastName: needsName ? nameFields.lastName : z.string(),
    username,
  });

/** Step one of a reset: whose password. */
export const findAccountSchema = z.object({ identifier: filled("your email or username") });

/** The last step of a reset. */
export const resetPasswordSchema = z.object({ ...newPasswordFields, signOutOthers: z.boolean() }).superRefine(checkNewPassword);
