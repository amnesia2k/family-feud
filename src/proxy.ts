import { clerkMiddleware } from "@clerk/nextjs/server";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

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

export default clerkMiddleware(async (auth, req) => {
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
