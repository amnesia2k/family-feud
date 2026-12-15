import { z } from "zod";

// Pictures in packs (a quiz's cover, a question's picture, a picture answer)
// are stored as the image host's ID, never as a URL: the server builds the
// URL, so a pack can't point a TV at any address it likes, and the host can be
// swapped without rewriting every pack. The ID is checked to the characters
// the image host issues, which also keeps it safe inside a URL path.

/** Letters, digits, `_`, `-` and `/` (folders), as the image host issues them. */
const IMAGE_ID_PATTERN = /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/;
const IMAGE_ID_MAX = 160;

export const imageIdSchema = z.string().max(IMAGE_ID_MAX).regex(IMAGE_ID_PATTERN, "That isn't an uploaded picture.");

export function isImageId(value: unknown): value is string {
  return imageIdSchema.safeParse(value).success;
}

/** File types a host may upload. GIFs keep their animation. */
export const IMAGE_FORMATS = ["jpg", "jpeg", "png", "gif", "webp"] as const;
export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;
/** Biggest file a host may upload. A phone photo fits; the host resizes for each screen anyway. */
export const IMAGE_MAX_MB = 5;
export const IMAGE_MAX_BYTES = IMAGE_MAX_MB * 1024 * 1024;

/** Widths the screens ask for, so each image is cached at a few sizes rather than one per screen size. */
export const IMAGE_WIDTHS = { thumb: 320, phone: 720, tv: 1600 } as const;
export type ImageWidth = keyof typeof IMAGE_WIDTHS;
