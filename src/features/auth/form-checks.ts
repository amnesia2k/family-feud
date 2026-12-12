import { notify } from "@/components/toast.tsx";
import { passwordProblem } from "./password-rules.ts";

/**
 * Our own form checks, so every message is one of our toasts (forms use
 * `noValidate`, which turns off the browser's tooltip bubbles). Each returns
 * true when the form may go ahead.
 */

/** Every field filled in. `fields` maps a label ("your email") to its value. */
export function checkFilled(fields: Record<string, string>): boolean {
  const empty = Object.entries(fields).find(([, value]) => !value.trim());
  if (!empty) return true;
  notify.error(`Enter ${empty[0]}`);
  return false;
}

/** A new password that meets the policy and matches its confirmation. */
export function checkNewPassword(password: string, confirm: string): boolean {
  const problem = passwordProblem(password);
  if (problem) {
    notify.error("Password isn't strong enough", { description: problem });
    return false;
  }
  if (password !== confirm) {
    notify.error("Passwords don't match", { description: "Type the same password in both boxes." });
    return false;
  }
  return true;
}
