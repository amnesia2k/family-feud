"use client";

import { useReverification } from "@clerk/nextjs";
import type { UserResource } from "@clerk/nextjs/types";
import { useZodForm } from "@/features/forms/use-zod-form.ts";
import { profileSchema } from "./schemas/account-schemas.ts";
import type { OnNeedsReverification } from "./use-reverify.tsx";
import { withToast } from "./with-toast.ts";

/** First name, last name and username. Convex picks the change up from Clerk's webhook. */
export function ProfileSection({ user, onNeedsReverification }: { user: UserResource; onNeedsReverification: OnNeedsReverification }) {
  const form = useZodForm(profileSchema, { firstName: user.firstName ?? "", lastName: user.lastName ?? "", username: user.username ?? "" });
  const update = useReverification((params: Parameters<UserResource["update"]>[0]) => user.update(params), { onNeedsReverification });
  const { isSubmitting } = form.formState;

  const [firstName, lastName, username] = form.watch(["firstName", "lastName", "username"]);
  const changed = firstName.trim() !== (user.firstName ?? "") || lastName.trim() !== (user.lastName ?? "") || username.trim() !== (user.username ?? "");

  const save = form.submit(async (profile) => {
    const saved = await withToast(() => update(profile), {
      loading: "Saving your profile…",
      success: "Profile saved",
      error: "Couldn't save your profile. Try again.",
    });
    if (saved) form.reset(profile);
  });

  return (
    <form onSubmit={save} className="panel flex flex-col gap-4" noValidate>
      <h2 className="panel-heading-sm">Profile</h2>
      <div className="auth-field-row">
        <div>
          <label className="label" htmlFor="first-name">
            First name
          </label>
          <input id="first-name" className="input" {...form.field("firstName")} autoComplete="given-name" required />
        </div>
        <div>
          <label className="label" htmlFor="last-name">
            Last name
          </label>
          <input id="last-name" className="input" {...form.field("lastName")} autoComplete="family-name" required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="username">
          Username
        </label>
        <input id="username" className="input" {...form.field("username")} autoComplete="username" autoCapitalize="none" spellCheck={false} minLength={4} required aria-describedby="username-hint" />
        <p id="username-hint" className="mt-1 text-sm text-muted">
          You can sign in with it instead of your email.
        </p>
      </div>
      <button className="btn-primary self-start" disabled={isSubmitting || !changed}>
        {isSubmitting ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
