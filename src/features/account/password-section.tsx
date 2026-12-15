"use client";

import { useReverification } from "@clerk/nextjs";
import type { UserResource } from "@clerk/nextjs/types";
import { PasswordInput } from "@/components/password-input.tsx";
import { PasswordStrength } from "@/features/auth/password-strength.tsx";
import { useZodForm } from "@/features/forms/use-zod-form.ts";
import { passwordChangeSchema } from "./schemas/account-schemas.ts";
import type { OnNeedsReverification } from "./use-reverify.tsx";
import { withToast } from "./with-toast.ts";

const EMPTY = { current: "", password: "", confirm: "", signOutOthers: true };

/**
 * Change the password, or set one for a host who signed up with Google (so
 * they can also sign in with email or username).
 */
export function PasswordSection({ user, onNeedsReverification }: { user: UserResource; onNeedsReverification: OnNeedsReverification }) {
  const hasPassword = user.passwordEnabled;
  const form = useZodForm(passwordChangeSchema(hasPassword), EMPTY);
  const { isSubmitting } = form.formState;
  const updatePassword = useReverification((params: Parameters<UserResource["updatePassword"]>[0]) => user.updatePassword(params), { onNeedsReverification });

  const save = form.submit(async ({ current, password, signOutOthers }) => {
    const done = await withToast(() => updatePassword({ newPassword: password, currentPassword: hasPassword ? current : undefined, signOutOfOtherSessions: signOutOthers }), {
      loading: hasPassword ? "Changing your password…" : "Setting your password…",
      success: hasPassword ? "Password changed" : "Password set. You can sign in with it too.",
      error: "Couldn't change your password. Try again.",
    });
    if (done) form.reset(EMPTY);
  });

  return (
    <form onSubmit={save} className="panel flex flex-col gap-4" noValidate>
      <div>
        <h2 className="panel-heading-sm">{hasPassword ? "Password" : "Set a password"}</h2>
        {!hasPassword && <p className="text-muted">You sign in with Google. Add a password to also sign in with your email or username.</p>}
      </div>
      {hasPassword && (
        <div>
          <label className="label" htmlFor="current-password">
            Current password
          </label>
          <PasswordInput id="current-password" className="input" {...form.field("current")} autoComplete="current-password" required />
        </div>
      )}
      <div className="auth-field-row">
        <div>
          <label className="label" htmlFor="new-password">
            New password
          </label>
          <PasswordInput id="new-password" className="input" {...form.field("password")} autoComplete="new-password" required />
        </div>
        <div>
          <label className="label" htmlFor="confirm-new-password">
            Confirm new password
          </label>
          <PasswordInput id="confirm-new-password" className="input" {...form.field("confirm")} autoComplete="new-password" required />
        </div>
      </div>
      <PasswordStrength password={form.watch("password")} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...form.register("signOutOthers")} />
        Sign out of every other device
      </label>
      <button className="btn-primary self-start" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : hasPassword ? "Change password" : "Set password"}
      </button>
    </form>
  );
}
