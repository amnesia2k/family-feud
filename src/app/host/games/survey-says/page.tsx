import type { Metadata } from "next";
import { SurveySaysSetup } from "@/features/games/survey-says-setup.tsx";

export const metadata: Metadata = { title: "Set up Survey Says", robots: { index: false } };

// Private page that renders behind the host sign-in gate (see host/layout.tsx).
// instant = false on a layout only covers its own segment, so each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function SurveySaysSetupPage() {
  return <SurveySaysSetup />;
}
