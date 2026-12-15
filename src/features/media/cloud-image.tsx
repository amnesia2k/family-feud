"use client";

import type { ImageWidth } from "@/platform/images.ts";
import { useImageUrl } from "./use-image-url.ts";

interface CloudImageProps {
  id: string | null | undefined;
  width: ImageWidth;
  /** Say what the picture shows; "" when the text next to it already says it. */
  alt: string;
  className?: string;
}

/**
 * A pack picture. A plain <img>: the image host already resizes it and picks
 * the format for each browser, which is the work next/image would do.
 * Renders nothing until the URL is known, so layouts must not depend on it.
 */
export function CloudImage({ id, width, alt, className = "" }: CloudImageProps) {
  const url = useImageUrl()(id, width);
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading="lazy" decoding="async" draggable={false} className={className} />;
}
