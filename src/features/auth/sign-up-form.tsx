"use client";

import { useSignUp } from "@clerk/nextjs";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ComponentProps } from "react";
import { PasswordInput } from "@/components/password-input.tsx";
import { SiteIcon } from "@/components/site-icon";
import { authStep, startAuthToast } from "./auth-toast.ts";
import { useZodForm } from "@/features/forms/use-zod-form.ts";
import { PasswordStrength } from "./password-strength.tsx";
import { GoogleButton } from "./google-button.tsx";
import { safeRedirect } from "./redirect-target.ts";
import { codeSchema, missingDetailsSchema, signUpSchema } from "./schemas/auth-schemas.ts";
import { useFinishAuth } from "./use-finish-auth.ts";

/**
 * Host sign-up on our own screen: first and last name, username, email,
 * password + confirmation (email confirmed by a code), or Google. Google gives
 * us the name and email but not a username, so those sign-ups come back here
 * to pick one. Guests never sign up: they join rooms with a code.
 */
export function SignUpForm() {
  const { signUp } = useSignUp();
  const redirectTo = safeRedirect(useSearchParams().get("redirect_url"));
  const pending = signUp.status === "missing_requirements";
  const awaitingCode = pending && signUp.unverifiedFields.includes("email_address");
  // Set when a Google sign-up lands here from /sso-callback without a username.
  const needsDetails = pending && !awaitingCode && signUp.missingFields.length > 0;
  if (awaitingCode) return <CodeStep redirectTo={redirectTo} />;
  if (needsDetails) return <MissingDetailsStep redirectTo={redirectTo} needsName={signUp.missingFields.includes("first_name") || signUp.missingFields.includes("last_name")} />;
  return <DetailsStep redirectTo={redirectTo} />;
}

type AuthToast = ReturnType<typeof startAuthToast>;

/** Clerk may still want details (a Google sign-up without a username); otherwise sign in and go. */
function useFinishSignUp(redirectTo: string) {
  const { signUp } = useSignUp();
  const finish = useFinishAuth(redirectTo);
  return async (toast: AuthToast) => {
    if (signUp.status !== "complete") return toast.end();
    toast.succeed("Account created", "Welcome to the party!");
    await signUp.finalize({ navigate: finish });
  };
}

function DetailsStep({ redirectTo }: { redirectTo: string }) {
  const { signUp, fetchStatus } = useSignUp();
  const form = useZodForm(signUpSchema, { firstName: "", lastName: "", username: "", email: "", password: "", confirm: "" });
  const busy = fetchStatus === "fetching";

  // The schema checks the password too, so a typo never reaches Clerk as the real password.
  const submit = form.submit(async ({ firstName, lastName, username, email, password }) => {
    const toast = startAuthToast("Creating your account…");
    const { error } = await signUp.password({ firstName, lastName, username, emailAddress: email, password });
    if (error) return toast.fail(error, "Couldn't create your account");
    const sent = await signUp.verifications.sendEmailCode();
    if (sent.error) return toast.fail(sent.error, "Couldn't send your code");
    toast.inform("Check your email", `We sent a code to ${email}.`);
  });

  return (
    <form className="auth-card auth-card-wide" onSubmit={submit} noValidate>
      <div className="auth-card-head">
        <SiteIcon name="crown" />
        <h1>Create a host account</h1>
        <p>Hosts run the games. Guests join from their phones without an account.</p>
      </div>
      <GoogleButton redirectTo={redirectTo} />
      <div className="auth-divider" />
      <div className="auth-field-row">
        <Field id="first-name" label="First name" {...form.field("firstName")} autoComplete="given-name" maxLength={50} />
        <Field id="last-name" label="Last name" {...form.field("lastName")} autoComplete="family-name" maxLength={50} />
      </div>
      <div className="auth-field-row">
        <UsernameField {...form.field("username")} />
        <Field id="email" label="Email" type="email" {...form.field("email")} autoComplete="email" />
      </div>
      <div className="auth-field-row">
        <Field id="password" label="Password" type="password" {...form.field("password")} autoComplete="new-password" />
        <Field id="confirm-password" label="Confirm password" type="password" {...form.field("confirm")} autoComplete="new-password" />
      </div>
      <PasswordStrength password={form.watch("password")} />
      <button className="btn-primary w-full" disabled={busy}>
        Create account
      </button>
      {/* Clerk mounts its bot-protection challenge here when it needs one. */}
      <div id="clerk-captcha" />
      <p className="text-center text-sm text-muted">
        Already a host?{" "}
        <Link className="font-semibold text-brand underline" href={`/sign-in?redirect_url=${encodeURIComponent(redirectTo)}`}>
          Sign in
        </Link>
      </p>
    </form>
  );
}

function CodeStep({ redirectTo }: { redirectTo: string }) {
  const { signUp, fetchStatus } = useSignUp();
  const finishSignUp = useFinishSignUp(redirectTo);
  const form = useZodForm(codeSchema, { code: "" });
  const busy = fetchStatus === "fetching";

  const submit = form.submit(async ({ code }) => {
    const toast = startAuthToast("Checking your code…");
    const { error } = await signUp.verifications.verifyEmailCode({ code });
    if (error) return toast.fail(error, "That code didn't work");
    await finishSignUp(toast);
  });

  function resendCode() {
    void authStep(() => signUp.verifications.sendEmailCode(), { loading: "Sending a new code…", success: "New code sent", description: "Check your inbox.", error: "Couldn't send a code" });
  }

  return (
    <form className="auth-card" onSubmit={submit} noValidate>
      <div className="auth-card-head">
        <SiteIcon name="key" />
        <h1>Check your email</h1>
        <p>Enter the code we sent to {signUp.emailAddress || "your email"}.</p>
      </div>
      <Field id="code" label="Code" className="input tracking-[0.3em]" {...form.field("code")} inputMode="numeric" autoComplete="one-time-code" />
      <button className="btn-primary w-full" disabled={busy}>
        Verify and continue
      </button>
      <button type="button" className="btn-secondary w-full" disabled={busy} onClick={resendCode}>
        Send a new code
      </button>
      <button type="button" className="text-sm text-muted underline" onClick={() => signUp.reset()}>
        Use a different email
      </button>
    </form>
  );
}

/** A Google sign-up gives us the name and email but not a username, so it comes back here to pick one. */
function MissingDetailsStep({ redirectTo, needsName }: { redirectTo: string; needsName: boolean }) {
  const { signUp, fetchStatus } = useSignUp();
  const finishSignUp = useFinishSignUp(redirectTo);
  const form = useZodForm(missingDetailsSchema(needsName), { firstName: "", lastName: "", username: "" });
  const busy = fetchStatus === "fetching";

  const submit = form.submit(async ({ firstName, lastName, username }) => {
    const toast = startAuthToast("Saving your details…");
    const { error } = await signUp.update({ username, ...(needsName ? { firstName, lastName } : {}) });
    if (error) return toast.fail(error, "Couldn't save your details");
    await finishSignUp(toast);
  });

  return (
    <form className="auth-card auth-card-wide" onSubmit={submit} noValidate>
      <div className="auth-card-head">
        <SiteIcon name="crown" />
        <h1>Finish your account</h1>
        <p>Pick a username. You can sign in with it or your email.</p>
      </div>
      {needsName && (
        <div className="auth-field-row">
          <Field id="first-name" label="First name" {...form.field("firstName")} autoComplete="given-name" maxLength={50} />
          <Field id="last-name" label="Last name" {...form.field("lastName")} autoComplete="family-name" maxLength={50} />
        </div>
      )}
      <UsernameField {...form.field("username")} />
      <button className="btn-primary w-full" disabled={busy}>
        Continue
      </button>
      <button type="button" className="text-sm text-muted underline" onClick={() => signUp.reset()}>
        Start over
      </button>
    </form>
  );
}

function UsernameField(props: Omit<FieldProps, "id" | "label">) {
  return <Field id="username" label="Username" autoComplete="username" autoCapitalize="none" spellCheck={false} minLength={4} maxLength={64} {...props} />;
}

type FieldProps = Omit<ComponentProps<"input">, "id"> & { id: string; label: string };

/** A labelled, required input, registered with the form. Problems show as toasts. */
function Field({ id, label, className = "input", type, ...input }: FieldProps) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {type === "password" ? <PasswordInput id={id} className={className} required {...input} /> : <input id={id} type={type} className={className} required {...input} />}
    </div>
  );
}
