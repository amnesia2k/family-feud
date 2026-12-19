import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { AuthLayout } from "@/features/auth/auth-layout.tsx";
import { Suspense } from "react";
import { SignInForm } from "@/features/auth/sign-in-form.tsx";

export const metadata: Metadata = pageMeta({ title: "Host sign in", description: "Sign in to host party games on PartyDeck. Your packs and rooms are where you left them.", index: false });

export default function SignInPage() {
  return (
    <AuthLayout headline="Welcome back, host." tagline="Your packs and rooms are where you left them.">
      {/* The form reads ?redirect_url=, which is request data. */}
      <Suspense>
        <SignInForm />
      </Suspense>
    </AuthLayout>
  );
}
