import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMeta } from "@/lib/site";

// Private pages behind the host sign-in gate (see host/layout.tsx). This opts
// the layout segment out of instant-navigation validation; the list and editor
// pages each repeat it, because it covers only the segment it is set on.
export const instant = false;

export const metadata: Metadata = pageMeta({ title: "Question packs", description: "Write question packs for your crowd, or start from a built-in one.", index: false });

export default function PacksLayout({ children }: { children: ReactNode }) {
  return children;
}
