import type { Metadata } from "next";
import { isProduction, serverEnv } from "@/config/server-env.ts";

// One source for everything search engines and link previews read.

// PartyDeck is the working platform name and Survey Says the survey game (decisions U1, U2).
export const SITE_NAME = "PartyDeck";

export const SITE_DESCRIPTION =
  "Party games for weddings, birthdays and office parties. Put the board on the TV, every guest plays from their phone, and you run the show. Play Survey Says with Fast Money, the Quiz Race speed quiz, or Guess the Word charades. Free, no app needed.";

export const SITE_KEYWORDS = [
  "PartyDeck",
  "party games",
  "wedding games",
  "office party games",
  "Survey Says",
  "survey game online",
  "survey game maker",
  "play a survey game with friends",
  "survey game night",
  "phone buzzer game",
  "survey says game",
  "party game",
  "youth group game",
  "church game night",
  "Fast Money",
  "Quiz Race",
  "party quiz game",
  "live quiz with phones",
  "Guess the Word",
  "charades game online",
  "describe the word game",
];

/**
 * Public address of the site, used for canonical links, the sitemap and
 * share images. Set SITE_URL (or PUBLIC_URL) when the image is built; pages
 * are prerendered, so the value is baked in at build time.
 */
export const SITE_URL = new URL((serverEnv.SITE_URL || serverEnv.PUBLIC_URL || "http://localhost:3000").replace(/\/$/, ""));

/** Routes worth finding in search. Everything else is a private game screen. */
export const PUBLIC_ROUTES = [
  { path: "/", priority: 1, changeFrequency: "monthly" },
  { path: "/games", priority: 0.8, changeFrequency: "monthly" },
  { path: "/how-to-play", priority: 0.8, changeFrequency: "monthly" },
  { path: "/host", priority: 0.7, changeFrequency: "yearly" },
  { path: "/join", priority: 0.6, changeFrequency: "yearly" },
] as const;

/** Per-room and tooling routes that should never show up in search results. */
export const PRIVATE_PREFIXES = ["/host/", "/join/", "/display/", "/fixtures", "/dev/", "/api/"];

/** Dev-only routes (/dev/*, /fixtures). Never served in production unless SHOW_DEV_ROUTES=1 on a preview deploy. */
export const showDevRoutes = !isProduction || serverEnv.SHOW_DEV_ROUTES === "1";

// Share images are not set here: each route folder has its own
// opengraph-image.tsx (features/share-card), and Next adds the nearest one to
// the page. X reads og:image when there is no twitter:image.

/** Open Graph + Twitter tags for an indexable page. */
export function shareTags(path: string, title: string, description: string): Pick<Metadata, "alternates" | "openGraph" | "twitter"> {
  return {
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", url: path, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * Metadata for one page. Titles are absolute so nested layouts can't drop the
 * site-name suffix, and child openGraph/twitter objects replace the parent's,
 * so each page states its own. Private pages are kept out of search and drop
 * the inherited canonical, but keep their own title and card: an invite link
 * pasted in a group chat should still preview as an invite.
 */
export function pageMeta({ title, description, path, index = true }: { title: string; description: string; path?: string; index?: boolean }): Metadata {
  const full = `${title} · ${SITE_NAME}`;
  if (!index || path === undefined) {
    return {
      title: { absolute: full },
      description,
      robots: { index: false, follow: false },
      alternates: null,
      openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", title: full, description },
      twitter: { card: "summary_large_image", title: full, description },
    };
  }
  return { title: { absolute: full }, description, ...shareTags(path, full, description) };
}
