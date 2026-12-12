import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMeta, showDevRoutes } from "@/lib/site";
import { QuickPollSetup } from "@/games/quick-poll/screens/setup.tsx";

export const metadata: Metadata = pageMeta({ title: "Quick Poll (test game)", description: "A test game for the platform.", index: false });

// Private page behind the host sign-in gate (see host/layout.tsx).
export const instant = false;

/** Development-only: Quick Poll is a test game, so production never shows it. */
export default function QuickPollSetupPage() {
  if (!showDevRoutes) notFound();
  return <QuickPollSetup />;
}
