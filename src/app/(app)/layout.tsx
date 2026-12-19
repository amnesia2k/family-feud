import { ClerkProvider } from "@clerk/nextjs";
import { ConvexClientProvider } from "@/features/auth/convex-client-provider.tsx";

// Everything that signs in or plays a game lives under this route group, so
// only these pages load the Clerk and Convex clients. The public pages (home,
// how to play, the games catalogue) sit outside it and stay light: those two
// clients were most of their Lighthouse mobile cost. The group adds nothing
// to the URL.

/** Clerk and Convex for the app: auth screens, host pages, the TV board and guests' phones. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    // Context only: our own auth screens use Clerk's hooks. Clerk must wrap
    // Convex so Convex can ask Clerk for the session token. Custom sign-in
    // screens only (no Clerk UI components), so skip Clerk's ~300 KB UI bundle.
    <ClerkProvider prefetchUI={false}>
      <ConvexClientProvider>{children}</ConvexClientProvider>
    </ClerkProvider>
  );
}
