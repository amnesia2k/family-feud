"use client";

import { useSignIn } from "@clerk/nextjs";
import Link from "next/link";
import { useState } from "react";
import { PasswordInput } from "@/components/password-input.tsx";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { authStep, startAuthToast } from "./auth-toast.ts";
import { FieldError, GlobalErrors } from "./field-error.tsx";
import { MIN_PASSWORD_LENGTH } from "./password-rules.ts";
import { DEFAULT_AFTER_AUTH } from "./redirect-target.ts";
import { useFinishAuth } from "./use-finish-auth.ts";

/**
 * Reset a forgotten password on our own screens: find the account by email
 * or username, enter the code Clerk emails, choose a new password, and land
 * signed in. Steps follow Clerk's sign-in status, so a reload mid-way picks up
 * where the host left off.
 */
export function ForgotPasswordForm() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const finish = useFinishAuth(DEFAULT_AFTER_AUTH);
  const [identifier, setIdentifier] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [mismatch, setMismatch] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const busy = fetchStatus === "fetching";

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    const toast = startAuthToast("Finding your account…");
    const { error } = await signIn.create({ identifier: identifier.trim() });
    if (error) return toast.fail(error, "Couldn't find that account");
    const sent = await signIn.resetPasswordEmailCode.sendCode();
    if (sent.error) return toast.fail(sent.error, "Couldn't send your code");
    toast.inform("Check your email", "We sent you a code to reset your password.");
    setCodeSent(true);
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    await authStep(() => signIn.resetPasswordEmailCode.verifyCode({ code: code.trim() }), {
      loading: "Checking your code…",
      success: "Code accepted",
      description: "Now choose a new password.",
      error: "That code didn't work",
    });
  }

  function resendCode() {
    void authStep(() => signIn.resetPasswordEmailCode.sendCode(), { loading: "Sending a new code…", success: "New code sent", description: "Check your inbox.", error: "Couldn't send a code" });
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setMismatch(true);
      notify.error("Passwords don't match.");
      return;
    }
    const toast = startAuthToast("Saving your new password…");
    const { error } = await signIn.resetPasswordEmailCode.submitPassword({ password, signOutOfOtherSessions: signOutOthers });
    if (error) return toast.fail(error, "Couldn't save your password");
    if (signIn.status === "complete") {
      toast.succeed("Password changed", "You're signed in.");
      await signIn.finalize({ navigate: finish });
      return;
    }
    // Accounts with an extra sign-in step finish on the sign-in screen.
    toast.succeed("Password changed", "Sign in with your new password to finish.");
    setNeedsSignIn(true);
  }

  function startOver() {
    signIn.reset();
    setCodeSent(false);
    setCode("");
  }

  if (needsSignIn) {
    return (
      <div className="auth-card">
        <div className="auth-card-head">
          <SiteIcon name="check" />
          <h1>Password changed</h1>
          <p>Sign in with your new password to finish.</p>
        </div>
        <Link className="btn-primary w-full" href="/sign-in">
          Go to sign in
        </Link>
      </div>
    );
  }

  if (signIn.status === "needs_new_password") {
    return (
      <form className="auth-card" onSubmit={savePassword}>
        <div className="auth-card-head">
          <SiteIcon name="key" />
          <h1>Choose a new password</h1>
          <p>At least {MIN_PASSWORD_LENGTH} characters. A short phrase works well.</p>
        </div>
        <GlobalErrors errors={errors.global} />
        <div>
          <label className="label" htmlFor="password">
            New password
          </label>
          <PasswordInput
            id="password"
            className="input"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setMismatch(false);
            }}
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            required
          />
          <FieldError error={errors.fields.password} />
        </div>
        <div>
          <label className="label" htmlFor="confirm">
            Confirm new password
          </label>
          <PasswordInput
            id="confirm"
            className="input"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setMismatch(false);
            }}
            autoComplete="new-password"
            required
          />
          {mismatch && <FieldError error={{ message: "Passwords don't match." }} />}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={signOutOthers} onChange={(e) => setSignOutOthers(e.target.checked)} />
          Sign out of every other device
        </label>
        <button className="btn-primary w-full" disabled={busy}>
          Save and sign in
        </button>
      </form>
    );
  }

  if (codeSent) {
    return (
      <form className="auth-card" onSubmit={verifyCode}>
        <div className="auth-card-head">
          <SiteIcon name="key" />
          <h1>Check your email</h1>
          <p>We sent a code to the email on your account. It may take a minute to arrive.</p>
        </div>
        <GlobalErrors errors={errors.global} />
        <div>
          <label className="label" htmlFor="code">
            Code
          </label>
          <input id="code" className="input tracking-[0.3em]" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" required />
          <FieldError error={errors.fields.code} />
        </div>
        <button className="btn-primary w-full" disabled={busy || !code.trim()}>
          Continue
        </button>
        <button type="button" className="btn-secondary w-full" disabled={busy} onClick={resendCode}>
          Send a new code
        </button>
        <button type="button" className="text-sm text-muted underline" onClick={startOver}>
          Use a different account
        </button>
      </form>
    );
  }

  return (
    <form className="auth-card" onSubmit={sendCode}>
      <div className="auth-card-head">
        <SiteIcon name="key" />
        <h1>Forgot your password?</h1>
        <p>Enter your email or username and we&apos;ll email you a code to set a new one.</p>
      </div>
      <GlobalErrors errors={errors.global} />
      <div>
        <label className="label" htmlFor="identifier">
          Email or username
        </label>
        <input
          id="identifier"
          className="input"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
        <FieldError error={errors.fields.identifier} />
      </div>
      <button className="btn-primary w-full" disabled={busy}>
        Email me a code
      </button>
      <p className="text-center text-sm text-muted">
        Remembered it?{" "}
        <Link className="font-semibold text-royal underline" href="/sign-in">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
