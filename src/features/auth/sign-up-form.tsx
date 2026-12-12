"use client";

import { useSignUp } from "@clerk/nextjs";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { PasswordInput } from "@/components/password-input.tsx";
import { SiteIcon } from "@/components/site-icon";
import { authStep, startAuthToast } from "./auth-toast.ts";
import { checkFilled, checkNewPassword } from "./form-checks.ts";
import { PasswordStrength } from "./password-strength.tsx";
import { GoogleButton } from "./google-button.tsx";
import { safeRedirect } from "./redirect-target.ts";
import { useFinishAuth } from "./use-finish-auth.ts";

/**
 * Host sign-up on our own screen: first and last name, username, email,
 * password + confirmation (email confirmed by a code), or Google. Google gives
 * us the name and email but not a username, so those sign-ups come back here
 * to pick one. Guests never sign up: they join rooms with a code.
 */
export function SignUpForm() {
  const { signUp, fetchStatus } = useSignUp();
  const redirectTo = safeRedirect(useSearchParams().get("redirect_url"));
  const finish = useFinishAuth(redirectTo);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const busy = fetchStatus === "fetching";

  const pending = signUp.status === "missing_requirements";
  const awaitingCode = pending && signUp.unverifiedFields.includes("email_address");
  // Set when a Google sign-up lands here from /sso-callback without a username.
  const needsDetails = pending && !awaitingCode && signUp.missingFields.length > 0;
  const needsName = signUp.missingFields.includes("first_name") || signUp.missingFields.includes("last_name");

  async function submitDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!checkFilled({ "your first name": firstName, "your last name": lastName, "a username": username, "your email": email })) return;
    // Checked here too, so a typo never reaches Clerk as the real password.
    if (!checkNewPassword(password, confirmPassword)) return;
    const toast = startAuthToast("Creating your account…");
    const { error } = await signUp.password({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      username: username.trim(),
      emailAddress: email.trim(),
      password,
    });
    if (error) return toast.fail(error, "Couldn't create your account");
    const sent = await signUp.verifications.sendEmailCode();
    if (sent.error) return toast.fail(sent.error, "Couldn't send your code");
    toast.inform("Check your email", `We sent a code to ${email.trim()}.`);
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    if (!checkFilled({ "the code from your email": code })) return;
    const toast = startAuthToast("Checking your code…");
    const { error } = await signUp.verifications.verifyEmailCode({ code: code.trim() });
    if (error) return toast.fail(error, "That code didn't work");
    await finishSignUp(toast);
  }

  function resendCode() {
    void authStep(() => signUp.verifications.sendEmailCode(), { loading: "Sending a new code…", success: "New code sent", description: "Check your inbox.", error: "Couldn't send a code" });
  }

  /** Clerk may still want details (a Google sign-up without a username). */
  async function finishSignUp(toast: ReturnType<typeof startAuthToast>) {
    if (signUp.status !== "complete") return toast.end();
    toast.succeed("Account created", "Welcome to the party!");
    await signUp.finalize({ navigate: finish });
  }

  async function submitMissing(e: React.FormEvent) {
    e.preventDefault();
    if (!checkFilled({ ...(needsName ? { "your first name": firstName, "your last name": lastName } : {}), "a username": username })) return;
    const name = needsName ? { firstName: firstName.trim(), lastName: lastName.trim() } : {};
    const toast = startAuthToast("Saving your details…");
    const { error } = await signUp.update({ username: username.trim(), ...name });
    if (error) return toast.fail(error, "Couldn't save your details");
    await finishSignUp(toast);
  }

  if (awaitingCode) {
    return (
      <form className="auth-card" onSubmit={submitCode} noValidate>
        <div className="auth-card-head">
          <SiteIcon name="key" />
          <h1>Check your email</h1>
          <p>Enter the code we sent to {email || "your email"}.</p>
        </div>
        <Field
          id="code"
          label="Code"
          className="input tracking-[0.3em]"
          value={code}
          onValue={setCode}
         
          inputMode="numeric"
          autoComplete="one-time-code"
        />
        <button className="btn-primary w-full" disabled={busy || !code.trim()}>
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

  const nameRow = (
    <div className="auth-field-row">
      <Field id="first-name" label="First name" value={firstName} onValue={setFirstName} autoComplete="given-name" maxLength={50} />
      <Field id="last-name" label="Last name" value={lastName} onValue={setLastName} autoComplete="family-name" maxLength={50} />
    </div>
  );
  const usernameField = (
    <Field
      id="username"
      label="Username"
      value={username}
      onValue={setUsername}
     
      autoComplete="username"
      autoCapitalize="none"
      spellCheck={false}
      minLength={4}
      maxLength={64}
    />
  );

  if (needsDetails) {
    return (
      <form className="auth-card auth-card-wide" onSubmit={submitMissing} noValidate>
        <div className="auth-card-head">
          <SiteIcon name="crown" />
          <h1>Finish your account</h1>
          <p>Pick a username. You can sign in with it or your email.</p>
        </div>
        {needsName && nameRow}
        {usernameField}
        <button className="btn-primary w-full" disabled={busy}>
          Continue
        </button>
        <button type="button" className="text-sm text-muted underline" onClick={() => signUp.reset()}>
          Start over
        </button>
      </form>
    );
  }

  return (
    <form className="auth-card auth-card-wide" onSubmit={submitDetails} noValidate>
      <div className="auth-card-head">
        <SiteIcon name="crown" />
        <h1>Create a host account</h1>
        <p>Hosts run the games. Guests join from their phones without an account.</p>
      </div>
      <GoogleButton redirectTo={redirectTo} />
      <div className="auth-divider" />
      {nameRow}
      <div className="auth-field-row">
        {usernameField}
        <Field id="email" label="Email" type="email" value={email} onValue={setEmail} autoComplete="email" />
      </div>
      <div className="auth-field-row">
        <Field
          id="password"
          label="Password"
          type="password"
          value={password}
          onValue={setPassword}
         
          autoComplete="new-password"
        />
        <Field
          id="confirm-password"
          label="Confirm password"
          type="password"
          value={confirmPassword}
          onValue={setConfirmPassword}
          autoComplete="new-password"
        />
      </div>
      <PasswordStrength password={password} />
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

type FieldProps = Omit<ComponentProps<"input">, "id" | "value" | "onChange"> & {
  id: string;
  label: string;
  value: string;
  onValue: (value: string) => void;
};

/** A labelled, required input. Problems show as toasts. */
function Field({ id, label, value, onValue, className = "input", type, ...input }: FieldProps) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {type === "password" ? (
        <PasswordInput id={id} className={className} value={value} onChange={(e) => onValue(e.target.value)} required {...input} />
      ) : (
        <input id={id} type={type} className={className} value={value} onChange={(e) => onValue(e.target.value)} required {...input} />
      )}
    </div>
  );
}
