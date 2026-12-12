import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { AccountSettings } from "@/features/account/account-settings.tsx";

export const metadata: Metadata = pageMeta({ title: "Your account", description: "Your PartyDeck host profile, sign-in details and look.", index: false });

// Private page that renders behind the host sign-in gate (see host/layout.tsx).
// instant = false on a layout only covers its own segment, so each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function AccountPage() {
  return <AccountSettings />;
}
