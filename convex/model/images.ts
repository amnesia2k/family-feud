import { cloudinaryImageStore } from "./cloudinary";

// Where pack pictures live. Everything that talks to the image host goes
// through this interface, so moving to another host means writing one new
// implementation and changing the line in `imageStore()`.

/** A one-off, signed permission for a browser to upload one picture straight to the image host. */
export interface SignedUpload {
  /** Where the browser POSTs the file (multipart form). */
  url: string;
  /** Form fields to send with the file, signature included. */
  fields: Record<string, string>;
  /** The form field the file itself goes in. */
  fileField: string;
}

export interface ImageStore {
  /** A signed upload, good for a few minutes. */
  signUpload(now: number): Promise<SignedUpload>;
  /**
   * How to turn an image ID into a URL: `{id}` and `{width}` are filled in by
   * the screen. The host resizes and picks the format, so a TV and a phone
   * each download only what they show.
   */
  urlTemplate(): string;
}

/** The configured image store, or null when this deployment has no keys set. */
export function imageStore(): ImageStore | null {
  return cloudinaryImageStore();
}
