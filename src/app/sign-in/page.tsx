import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/features/auth/sign-in-form.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

export const metadata: Metadata = { title: "Host sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <main className="auth-page">
      <ModeToggle className="mode-toggle-floating" />
      {/* The form reads ?redirect_url=, which is request data. */}
      <Suspense>
        <SignInForm />
      </Suspense>
    </main>
  );
}
