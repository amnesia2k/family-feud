import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMeta } from "@/lib/site";

// The packs list is a client page, which can't hold route segment config, so
// this layout carries it. Private page behind the host sign-in gate (see
// host/layout.tsx): opt out of instant-navigation validation.
export const instant = false;

export const metadata: Metadata = pageMeta({ title: "Question packs", description: "Write question packs for your crowd, or start from a built-in one.", index: false });

export default function PacksLayout({ children }: { children: ReactNode }) {
  return children;
}
