import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { AuthLayout } from "@/features/auth/auth-layout.tsx";
import { Suspense } from "react";
import { SignUpForm } from "@/features/auth/sign-up-form.tsx";

export const metadata: Metadata = pageMeta({ title: "Create a host account", description: "Host party games for free. Only the host needs an account; guests just scan the code and play.", index: false });

export default function SignUpPage() {
  return (
    <AuthLayout headline="Your first game night is minutes away." tagline="Make a free host account. Your guests never need one.">
      {/* The form reads ?redirect_url=, which is request data. */}
      <Suspense>
        <SignUpForm />
      </Suspense>
    </AuthLayout>
  );
}
