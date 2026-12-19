import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import type { Metadata } from "next";
import { AuthLayout } from "@/features/auth/auth-layout.tsx";

export const metadata: Metadata = { title: "Signing you in", robots: { index: false } };

/**
 * Google sends hosts back here. Clerk's callback handler renders no UI of its
 * own: it finishes the sign-in (or sign-up) and moves on to the page the host
 * started from, or to /sign-up when a new account still needs a username.
 */
export default function SsoCallbackPage() {
  return (
    <AuthLayout headline="Almost there." tagline="Finishing your Google sign-in.">
      <p className="text-muted">Signing you in…</p>
      {/* A Google sign-up still needs a username: /sign-up shows that step. */}
      <AuthenticateWithRedirectCallback signInUrl="/sign-in" signUpUrl="/sign-up" continueSignUpUrl="/sign-up" />
      {/* Bot protection can run during an OAuth sign-up. */}
      <div id="clerk-captcha" />
    </AuthLayout>
  );
}
