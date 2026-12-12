import type { Metadata } from "next";
import { AuthLayout } from "@/features/auth/auth-layout.tsx";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form.tsx";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthLayout headline="Locked out? Happens to the best hosts." tagline="We'll email you a code and you'll be back before the next round.">
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
