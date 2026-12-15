"use client";

import { useQuery } from "convex/react";
import { useCallback } from "react";
import { IMAGE_WIDTHS, type ImageWidth } from "@/platform/images.ts";
import { api } from "../../../convex/_generated/api";

/**
 * Turns image IDs into URLs at one of the standard widths. Returns null for
 * every ID while the template loads, or when this server has no image store.
 */
export function useImageUrl(): (id: string | null | undefined, width: ImageWidth) => string | null {
  const config = useQuery(api.media.config);
  const template = config?.urlTemplate ?? null;
  return useCallback(
    (id, width) => (template && id ? template.replace("{width}", String(IMAGE_WIDTHS[width])).replace("{id}", id) : null),
    [template],
  );
}
