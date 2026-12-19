import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { AuthLayout } from "@/features/auth/auth-layout.tsx";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form.tsx";

export const metadata: Metadata = pageMeta({ title: "Reset your password", description: "Get a code by email and choose a new password for your PartyDeck host account.", index: false });

export default function ForgotPasswordPage() {
  return (
    <AuthLayout headline="Locked out? Happens to the best hosts." tagline="We'll email you a code and you'll be back before the next round.">
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
