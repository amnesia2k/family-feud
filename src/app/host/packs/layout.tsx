import type { ReactNode } from "react";

// The packs list is a client page, which can't hold route segment config, so
// this layout carries it. Private page behind the host sign-in gate (see
// host/layout.tsx): opt out of instant-navigation validation.
export const instant = false;

export default function PacksLayout({ children }: { children: ReactNode }) {
  return children;
}
