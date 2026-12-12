import type { Metadata } from "next";

// One source for everything search engines and link previews read.

// PartyDeck is the working platform name and Survey Says the survey game (decisions U1, U2).
export const SITE_NAME = "PartyDeck";

export const SITE_DESCRIPTION =
  "Party games for weddings, birthdays and office parties. Put the board on the TV, every team buzzes in from their phone, and you run the show. Start with Survey Says, the survey showdown with Fast Money. Free, no app needed.";

export const SITE_KEYWORDS = [
  "PartyDeck",
  "party games",
  "wedding games",
  "office party games",
  "Family Feud",
  "Family Feud game",
  "Family Feud online",
  "Family Feud maker",
  "play Family Feud with friends",
  "Family Feud game night",
  "phone buzzer game",
  "survey says game",
  "party game",
  "youth group game",
  "church game night",
  "Fast Money",
];

/**
 * Public address of the site, used for canonical links, the sitemap and
 * share images. Set SITE_URL (or PUBLIC_URL) when the image is built; pages
 * are prerendered, so the value is baked in at build time.
 */
export const SITE_URL = new URL((process.env.SITE_URL || process.env.PUBLIC_URL || "http://localhost:3000").replace(/\/$/, ""));

/** Routes worth finding in search. Everything else is a private game screen. */
export const PUBLIC_ROUTES = [
  { path: "/", priority: 1, changeFrequency: "monthly" },
  { path: "/how-to-play", priority: 0.8, changeFrequency: "monthly" },
  { path: "/host", priority: 0.7, changeFrequency: "yearly" },
  { path: "/join", priority: 0.6, changeFrequency: "yearly" },
] as const;

/** Per-room and tooling routes that should never show up in search results. */
export const PRIVATE_PREFIXES = ["/host/", "/join/", "/display/", "/fixtures", "/dev/", "/api/"];

/** Dev-only routes (/dev/*, /fixtures). Never served in production unless SHOW_DEV_ROUTES=1 on a preview deploy. */
export const showDevRoutes = process.env.NODE_ENV !== "production" || process.env.SHOW_DEV_ROUTES === "1";

/** The generated share card (src/app/opengraph-image.tsx). */
export const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Family Feud: host a survey showdown with phone buzzers and a big-screen board",
};

/** Open Graph + Twitter tags for an indexable page. */
export function shareTags(path: string, title: string, description: string): Pick<Metadata, "alternates" | "openGraph" | "twitter"> {
  return {
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", url: path, title, description, images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE.url] },
  };
}

/**
 * Metadata for one page. Titles are absolute so nested layouts can't drop the
 * site-name suffix, and child openGraph/twitter objects replace the parent's,
 * so each page states its own. Private pages clear the inherited canonical and
 * share tags so they never point search engines at another page.
 */
export function pageMeta({ title, description, path, index = true }: { title: string; description: string; path?: string; index?: boolean }): Metadata {
  const full = `${title} · ${SITE_NAME}`;
  if (!index || path === undefined) {
    return { title: { absolute: full }, description, robots: { index: false, follow: false }, alternates: null, openGraph: null, twitter: null };
  }
  return { title: { absolute: full }, description, ...shareTags(path, full, description) };
}
