import { ClerkProvider } from "@clerk/nextjs";
import { DEFAULT_LOOK } from "@/platform/look.ts";
import type { Metadata, Viewport } from "next";
import { Baloo_2, Bricolage_Grotesque, DM_Sans, Lilita_One, Nunito } from "next/font/google";
import { MotionProvider } from "@/components/motion-provider";
import { AppToaster } from "@/components/toast.tsx";
import { ConvexClientProvider } from "@/features/auth/convex-client-provider.tsx";
import { BackGate } from "@/features/navigation/back-gate.tsx";
import { ModeSync } from "@/features/theme/mode-sync.tsx";
import { ThemeScript } from "@/features/theme/theme-script.tsx";
import { SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// The host picks a heading face and a text face (src/platform/look.ts). Only the
// defaults (Baloo 2 + Nunito) are preloaded; the others download only when a
// host's look uses them, because browsers fetch a font face only once
// something on the page needs it.
const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["500", "600", "700", "800"], preload: false });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"], preload: false });
// One weight only; globals.css turns off fake bold for it.
const lilita = Lilita_One({ variable: "--font-lilita", subsets: ["latin"], weight: "400", preload: false });
const FONT_VARIABLES = [baloo, nunito, bricolage, dmSans, lilita].map((font) => font.variable).join(" ");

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
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME}: Host a Game Night with Phone Buzzers`,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Browser chrome colour per device mode (Midnight & Mint, the default look).
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#17122b" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The pre-paint script sets data-mode and the look before React loads.
    <html lang="en" className={`${FONT_VARIABLES} h-full antialiased`} data-palette={DEFAULT_LOOK.palette} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col">
        {/* Context only: our own auth screens use Clerk's hooks. Clerk must wrap
            Convex so Convex can ask Clerk for the session token. */}
        {/* Custom sign-in screens only (no Clerk UI components), so skip loading Clerk's ~300 KB UI bundle. */}
        <ClerkProvider prefetchUI={false}>
          <ConvexClientProvider>
            <MotionProvider>{children}</MotionProvider>
            <AppToaster />
            <ModeSync />
            <BackGate />
          </ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
