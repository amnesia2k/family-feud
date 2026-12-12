import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <main className="auth-page">
      <ModeToggle className="mode-toggle-floating" />
      <ForgotPasswordForm />
    </main>
  );
}
