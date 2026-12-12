import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form.tsx";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <main className="auth-page">
      <ForgotPasswordForm />
    </main>
  );
}
