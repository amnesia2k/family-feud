import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({ title: "Question packs", description: "Your saved question packs.", index: false });

export default function PacksLayout({ children }: { children: ReactNode }) {
  return children;
}
