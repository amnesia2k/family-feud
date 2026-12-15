import { SignInAgain } from "@/features/admin/sign-in-again.tsx";

export const instant = false;

/** Shown by src/proxy.ts when an admin's sign-in is older than it allows. */
export default function AdminSignInAgainPage() {
  return <SignInAgain />;
}
