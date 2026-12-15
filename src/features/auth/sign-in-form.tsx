"use client";

import { useSignIn } from "@clerk/nextjs";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PasswordInput } from "@/components/password-input.tsx";
import { SiteIcon } from "@/components/site-icon";
import { authStep, startAuthToast } from "./auth-toast.ts";
import { useZodForm } from "@/features/forms/use-zod-form.ts";
import { GoogleButton } from "./google-button.tsx";
import { safeRedirect } from "./redirect-target.ts";
import { codeSchema, signInSchema } from "./schemas/auth-schemas.ts";
import { useFinishAuth } from "./use-finish-auth.ts";

/**
 * Host sign-in with email or username + password, or Google, on our own screen (no Clerk
 * UI components). A password sign-in from a new device can need an email
 * code first (Clerk's "client trust" check); that step is handled here too.
 */
export function SignInForm() {
  const { signIn } = useSignIn();
  const redirectTo = safeRedirect(useSearchParams().get("redirect_url"));
  const needsCode = signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor";
  return needsCode ? <CodeStep redirectTo={redirectTo} /> : <PasswordStep redirectTo={redirectTo} />;
}

function PasswordStep({ redirectTo }: { redirectTo: string }) {
  const { signIn, fetchStatus } = useSignIn();
  const finish = useFinishAuth(redirectTo);
  const form = useZodForm(signInSchema, { identifier: "", password: "" });
  const busy = fetchStatus === "fetching";

  const submit = form.submit(async ({ identifier, password }) => {
    const toast = startAuthToast("Signing you in…");
    const { error } = await signIn.password({ identifier, password });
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
  });

  return (
    <form className="auth-card" onSubmit={submit} noValidate>
      <div className="auth-card-head">
        <SiteIcon name="crown" />
        <h1>Host sign in</h1>
        <p>Sign in to run games and keep your question packs.</p>
      </div>
      <GoogleButton redirectTo={redirectTo} />
      <div className="auth-divider" />
      <div>
        <label className="label" htmlFor="identifier">
          Email or username
        </label>
        <input id="identifier" className="input" {...form.field("identifier")} autoComplete="username" autoCapitalize="none" spellCheck={false} required />
      </div>
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label className="label" htmlFor="password">
            Password
          </label>
          <Link className="text-sm font-semibold text-brand underline" href="/forgot-password">
            Forgot password?
          </Link>
        </div>
        <PasswordInput id="password" className="input" {...form.field("password")} autoComplete="current-password" required />
      </div>
      <button className="btn-primary w-full" disabled={busy}>
        Sign in
      </button>
      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link className="font-semibold text-brand underline" href={`/sign-up?redirect_url=${encodeURIComponent(redirectTo)}`}>
          Create a host account
        </Link>
      </p>
    </form>
  );
}

/** A password sign-in from a new device can need an email code first (Clerk's "client trust" check). */
function CodeStep({ redirectTo }: { redirectTo: string }) {
  const { signIn, fetchStatus } = useSignIn();
  const finish = useFinishAuth(redirectTo);
  const form = useZodForm(codeSchema, { code: "" });
  const busy = fetchStatus === "fetching";

  const submit = form.submit(async ({ code }) => {
    const toast = startAuthToast("Checking your code…");
    const { error } = await signIn.mfa.verifyEmailCode({ code });
    if (error) return toast.fail(error, "That code didn't work");
    if (signIn.status !== "complete") return toast.end();
    toast.succeed("Welcome back!");
    await signIn.finalize({ navigate: finish });
  });

  function resendCode() {
    void authStep(() => signIn.mfa.sendEmailCode(), { loading: "Sending a new code…", success: "New code sent", description: "Check your inbox.", error: "Couldn't send a code" });
  }

  return (
    <form className="auth-card" onSubmit={submit} noValidate>
      <div className="auth-card-head">
        <SiteIcon name="key" />
        <h1>Check your email</h1>
        <p>We sent a code to the email on your account to confirm it&apos;s you on this device.</p>
      </div>
      <div>
        <label className="label" htmlFor="code">
          Code
        </label>
        <input id="code" className="input tracking-[0.3em]" {...form.field("code")} inputMode="numeric" autoComplete="one-time-code" required />
      </div>
      <button className="btn-primary w-full" disabled={busy}>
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
