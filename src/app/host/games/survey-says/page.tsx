import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { SurveySaysSetup } from "@/features/games/survey-says-setup.tsx";

export const metadata: Metadata = pageMeta({ title: "Set up Survey Says", description: "Two teams, phone buzzers, a big-screen board and Fast Money. Pick the questions and put the board on the TV.", index: false });

// Private page that renders behind the host sign-in gate (see host/layout.tsx).
// instant = false on a layout only covers its own segment, so each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function SurveySaysSetupPage() {
  return <SurveySaysSetup />;
}
