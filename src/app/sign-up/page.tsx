import type { Metadata } from "next";
import { AuthLayout } from "@/features/auth/auth-layout.tsx";
import { Suspense } from "react";
import { SignUpForm } from "@/features/auth/sign-up-form.tsx";

export const metadata: Metadata = { title: "Create a host account", robots: { index: false } };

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
