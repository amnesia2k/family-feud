"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { notify } from "@/components/toast.tsx";
import { api } from "../../../convex/_generated/api";
import { useApplyLook } from "@/features/theme/look.ts";

/**
 * Host pages need a signed-in host with an account row in Convex.
 *
 * src/proxy.ts already redirects signed-out visitors before the page loads;
 * this covers a session that ends while the page is open. It also creates the
 * host's row on their first visit if Clerk's webhook hasn't delivered it yet,
 * so packs and games always have an owner to point at.
 */
export function RequireHost({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const ensureAccount = useMutation(api.users.ensure);
  const path = usePathname();
  const router = useRouter();
  const signedOut = !isLoading && !isAuthenticated;

  useEffect(() => {
    if (signedOut) router.replace(`/sign-in?redirect_url=${encodeURIComponent(path)}`);
  }, [signedOut, path, router]);

  // `me` is live, so it turns into the new row as soon as this lands.
  useEffect(() => {
    if (me === null) ensureAccount().catch(() => notify.error("Couldn't set up your account", { description: "Reload the page to try again." }));
  }, [me, ensureAccount]);

  // Host pages wear the host's own look.
  useApplyLook(me?.look);

  if (isAuthenticated && me) return children;
  return <LoadingScreen label={signedOut ? "Taking you to sign in" : "Getting things ready"} />;
}
