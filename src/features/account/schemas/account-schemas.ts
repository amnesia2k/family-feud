import { z } from "zod";
import { checkNewPassword, emailCode, filled, newPasswordFields, passwordEntered } from "@/features/forms/rules.ts";

/** First name, last name and username. */
export const profileSchema = z.object({
  firstName: filled("your first name"),
  lastName: filled("your last name"),
  username: filled("a username"),
});

/** Change a password (current one required), or set a first one after a Google sign-up. */
export const passwordChangeSchema = (hasPassword: boolean) =>
  z
    .object({
      current: hasPassword ? passwordEntered("your current password") : z.string(),
      ...newPasswordFields,
      signOutOthers: z.boolean(),
    })
    .superRefine(checkNewPassword);

/** Add another email address. */
export const addEmailSchema = z.object({ email: filled("an email address") });

/** Confirm an added address with its code. */
export const verifyEmailSchema = z.object({ code: emailCode, makePrimary: z.boolean() });
