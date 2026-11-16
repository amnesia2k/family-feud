import type { MetadataRoute } from "next";
import { PUBLIC_ROUTES, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_ROUTES.map((r) => ({
    url: new URL(r.path, SITE_URL).href,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
