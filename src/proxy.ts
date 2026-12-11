import { clerkMiddleware } from "@clerk/nextjs/server";

// Reads the Clerk session on every request so server code can call auth().
// Pages stay public; the old game server still owns room access until the
// Convex cut-over, and host-only Convex functions check the identity themselves.
export default clerkMiddleware();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
