// How the proxy treats the admin dashboard's addresses (docs/admin-plan.md,
// "Who can open it"). Pure, so it is tested without a server.

/** Where the dashboard really lives in src/app. Asked for directly, it is a 404. */
export const ADMIN_ROUTE = "/admin";

/** A path no page uses: rewriting to it shows the normal "not found" page with a 404. */
export const MISSING_ROUTE = "/__not-found";

export type AdminDecision =
  /** Not an admin address: the proxy carries on as usual. */
  | { kind: "pass" }
  /** Show the 404 page, as if nothing were here. */
  | { kind: "missing" }
  /** Show the dashboard. */
  | { kind: "admin" };

export function adminDecision(input: { path: string; adminPath: string | undefined; userId: string | null; adminIds: Set<string> }): AdminDecision {
  const { path, adminPath, userId, adminIds } = input;
  if (path === ADMIN_ROUTE || path.startsWith(`${ADMIN_ROUTE}/`)) return { kind: "missing" };
  if (!adminPath || (path !== adminPath && !path.startsWith(`${adminPath}/`))) return { kind: "pass" };
  if (userId === null || !adminIds.has(userId)) return { kind: "missing" };
  return { kind: "admin" };
}

/** Clerk user IDs from the comma-separated env list. */
export function parseAdminIds(list: string | undefined): Set<string> {
  return new Set((list ?? "").split(",").map((id) => id.trim()).filter(Boolean));
}

/** Headers on every admin response: never indexed, never cached, never named to another site. */
export const ADMIN_HEADERS: Record<string, string> = {
  "X-Robots-Tag": "noindex, nofollow",
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
};
