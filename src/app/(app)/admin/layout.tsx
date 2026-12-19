import type { Metadata } from "next";
import type { ReactNode } from "react";

// The admin dashboard. src/proxy.ts serves it only at the secret
// PARTYDECK_ADMIN_PATH and only to listed admins; at /admin it is a 404 for
// everyone. Convex's requireAdmin guards the data itself. See docs/admin-plan.md.
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

// Like the host pages, it renders in the browser after sign-in is confirmed,
// so it opts out of instant-navigation validation.
export const instant = false;

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
