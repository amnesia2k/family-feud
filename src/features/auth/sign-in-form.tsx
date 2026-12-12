"use client";

import { useSignIn } from "@clerk/nextjs";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PasswordInput } from "@/components/password-input.tsx";
import { SiteIcon } from "@/components/site-icon";
import { authStep, startAuthToast } from "./auth-toast.ts";
import { FieldError, GlobalErrors } from "./field-error.tsx";
import { GoogleButton } from "./google-button.tsx";
import { safeRedirect } from "./redirect-target.ts";
import { useFinishAuth } from "./use-finish-auth.ts";

/**
 * Host sign-in with email or username + password, or Google, on our own screen (no Clerk
 * UI components). A password sign-in from a new device can need an email
 * code first (Clerk's "client trust" check); that step is handled here too.
 */
export function SignInForm() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const redirectTo = safeRedirect(useSearchParams().get("redirect_url"));
  const finish = useFinishAuth(redirectTo);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const busy = fetchStatus === "fetching";

  const needsCode = signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor";

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    const toast = startAuthToast("Signing you in…");
    const { error } = await signIn.password({ identifier: identifier.trim(), password });
    if (error) return toast.fail(error, "Couldn't sign you in");
    if (signIn.status === "complete") {
      toast.succeed("Welcome back!");
      await signIn.finalize({ navigate: finish });
      return;
    }
    if (signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor") {
      const sent = await signIn.mfa.sendEmailCode();
      if (sent.error) return toast.fail(sent.error, "Couldn't send your code");
      toast.inform("Check your email", "We sent a code to confirm it's you.");
      return;
    }
    toast.end();
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    const toast = startAuthToast("Checking your code…");
    const { error } = await signIn.mfa.verifyEmailCode({ code: code.trim() });
    if (error) return toast.fail(error, "That code didn't work");
    if (signIn.status !== "complete") return toast.end();
    toast.succeed("Welcome back!");
    await signIn.finalize({ navigate: finish });
  }

  function resendCode() {
    void authStep(() => signIn.mfa.sendEmailCode(), { loading: "Sending a new code…", success: "New code sent", description: "Check your inbox.", error: "Couldn't send a code" });
  }

  if (needsCode) {
    return (
      <form className="auth-card" onSubmit={submitCode}>
        <div className="auth-card-head">
          <SiteIcon name="key" />
          <h1>Check your email</h1>
          <p>We sent a code to the email on your account to confirm it&apos;s you on this device.</p>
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
          Verify and sign in
        </button>
        <button type="button" className="btn-secondary w-full" disabled={busy} onClick={resendCode}>
          Send a new code
        </button>
        <button type="button" className="text-sm text-muted underline" onClick={() => signIn.reset()}>
          Start over
        </button>
      </form>
    );
  }

  return (
    <form className="auth-card" onSubmit={submitPassword}>
      <div className="auth-card-head">
        <SiteIcon name="crown" />
        <h1>Host sign in</h1>
        <p>Sign in to run games and keep your question packs.</p>
      </div>
      <GlobalErrors errors={errors.global} />
      <GoogleButton redirectTo={redirectTo} />
      <div className="auth-divider" />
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
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label className="label" htmlFor="password">
            Password
          </label>
          <Link className="text-sm font-semibold text-royal underline" href="/forgot-password">
            Forgot password?
          </Link>
        </div>
        <PasswordInput id="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        <FieldError error={errors.fields.password} />
      </div>
      <button className="btn-primary w-full" disabled={busy}>
        Sign in
      </button>
      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link className="font-semibold text-royal underline" href={`/sign-up?redirect_url=${encodeURIComponent(redirectTo)}`}>
          Create a host account
        </Link>
      </p>
    </form>
  );
}
