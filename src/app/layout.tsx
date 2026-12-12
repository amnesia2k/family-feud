import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Fredoka } from "next/font/google";
import { MotionProvider } from "@/components/motion-provider";
import { AppToaster } from "@/components/toast.tsx";
import { ConvexClientProvider } from "@/features/auth/convex-client-provider.tsx";
import { SHARE_IMAGE, SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// One rounded family across the app, matching the reference: regular weights
// for body copy, 600–700 for headings and controls.
const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: {
    default: `${SITE_NAME}: Host a Game Night with Phone Buzzers`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  category: "games",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    title: `${SITE_NAME}: Host a Game Night with Phone Buzzers`,
    description: SITE_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME}: Host a Game Night with Phone Buzzers`,
    description: SITE_DESCRIPTION,
    images: [SHARE_IMAGE.url],
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0055ff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fredoka.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* Context only: our own auth screens use Clerk's hooks. Clerk must wrap
            Convex so Convex can ask Clerk for the session token. */}
        <ClerkProvider>
          <ConvexClientProvider>
            <MotionProvider>{children}</MotionProvider>
            <AppToaster />
          </ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
