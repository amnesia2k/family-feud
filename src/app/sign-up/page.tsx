import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUpForm } from "@/features/auth/sign-up-form.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

export const metadata: Metadata = { title: "Create a host account", robots: { index: false } };

export default function SignUpPage() {
  return (
    <main className="auth-page">
      <ModeToggle className="mode-toggle-floating" />
      {/* The form reads ?redirect_url=, which is request data. */}
      <Suspense>
        <SignUpForm />
      </Suspense>
    </main>
  );
}
