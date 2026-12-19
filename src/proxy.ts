import { clerkMiddleware, type ClerkMiddlewareAuth } from "@clerk/nextjs/server";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { serverEnv } from "@/config/server-env.ts";
import { ADMIN_HEADERS, ADMIN_ROUTE, adminDecision, MISSING_ROUTE, parseAdminIds } from "@/features/admin/admin-route.ts";

// Host pages need an account: games and packs belong to one. Players and the
// TV board never sign in, so /join, /display and the rest stay public.
//
// This redirect is only a convenience so a signed-out host lands on the sign-in
// form instead of an empty console. It is not the access check: every Convex
// query and mutation checks the caller and the owner itself, so a path this
// misses still leaks nothing. That is why a plain prefix check is enough here
// (Clerk deprecated createRouteMatcher for exactly that reason).
function isHostPage(req: NextRequest): boolean {
  const path = req.nextUrl.pathname;
  return path === "/host" || path.startsWith("/host/");
}

/**
 * Share cards (opengraph-image) and the link-preview bots that fetch them
 * skip the redirect, so a host link pasted in a chat previews as its own
 * screen (Survey Says, packs) instead of the sign-in page. Safe for the same
 * reason as above: the page shell holds no data, Convex does the checking.
 */
const PREVIEW_BOT = /facebookexternalhit|facebot|twitterbot|whatsapp|slackbot|linkedinbot|discordbot|telegrambot|skypeuripreview|applebot|iframely|embedly|pinterest/i;

function isSharePreview(req: NextRequest): boolean {
  if (req.nextUrl.pathname.endsWith("/opengraph-image")) return true;
  return PREVIEW_BOT.test(req.headers.get("user-agent") ?? "");
}

const ADMIN_IDS = parseAdminIds(serverEnv.PARTYDECK_ADMIN_CLERK_IDS);
/** An admin who last proved who they are longer ago than this signs in again first (Clerk's free plan has no second factor). */
const ADMIN_REAUTH_MINUTES = 12 * 60;

/**
 * The admin dashboard is hidden (docs/admin-plan.md): it answers only at the
 * secret PARTYDECK_ADMIN_PATH, only to a listed admin, and is a plain 404 to
 * everyone else, including at its real route. Convex's requireAdmin is the
 * lock on the data; this keeps the page from being found at all.
 */
async function adminResponse(auth: ClerkMiddlewareAuth, req: NextRequest): Promise<NextResponse | null> {
  const path = req.nextUrl.pathname;
  const adminPath = serverEnv.PARTYDECK_ADMIN_PATH;
  const decision = adminDecision({ path, adminPath, userId: (await auth()).userId, adminIds: ADMIN_IDS });
  if (decision.kind === "pass") return null;
  if (decision.kind === "missing") return NextResponse.rewrite(new URL(MISSING_ROUTE, req.url));

  const { has } = await auth();
  const fresh = has({ reverification: { level: "first_factor", afterMinutes: ADMIN_REAUTH_MINUTES } });
  const target = new URL(fresh ? ADMIN_ROUTE + path.slice(adminPath!.length) : `${ADMIN_ROUTE}/sign-in-again`, req.url);
  target.search = req.nextUrl.search;
  const response = NextResponse.rewrite(target);
  for (const [name, value] of Object.entries(ADMIN_HEADERS)) response.headers.set(name, value);
  return response;
}

/** The sign-in and sign-up forms; a host who is already signed in has no use for them. */
function isAuthPage(req: NextRequest): boolean {
  const path = req.nextUrl.pathname;
  return path === "/sign-in" || path === "/sign-up";
}

export default clerkMiddleware(async (auth, req) => {
  const admin = await adminResponse(auth, req);
  if (admin) return admin;
  if (isAuthPage(req)) {
    const { userId } = await auth();
    if (userId) return NextResponse.redirect(new URL("/host", req.url));
    return;
  }
  if (!isHostPage(req) || isSharePreview(req)) return;
  const { userId } = await auth();
  if (userId) return;
  // A same-site path, so the sign-in form's redirect check accepts it and the
  // host lands back on the exact page (a room console, a pack) they opened.
  const signIn = new URL("/sign-in", req.url);
  signIn.searchParams.set("redirect_url", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(signIn);
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
