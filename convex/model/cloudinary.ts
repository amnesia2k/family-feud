import { IMAGE_FORMATS } from "../../src/platform/images.ts";
import type { ImageStore, SignedUpload } from "./images";

// Cloudinary as the image store. Uploads are signed here with the API secret,
// so the browser can send a file straight to Cloudinary without ever seeing
// the secret, and only in the shape we signed: our upload preset (its folder,
// no overwrites) and picture formats only.
//
// Env (Convex): CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.

/** The signed upload preset set up in the Cloudinary console (see docs/TODO.md › Images). */
const UPLOAD_PRESET = "partydeck_quiz";

export function cloudinaryImageStore(): ImageStore | null {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return null;
  return {
    async signUpload(now: number): Promise<SignedUpload> {
      const params: Record<string, string> = {
        allowed_formats: IMAGE_FORMATS.join(","),
        timestamp: String(Math.floor(now / 1000)),
        upload_preset: UPLOAD_PRESET,
      };
      const signature = await sign(params, secret);
      return { url: `https://api.cloudinary.com/v1_1/${cloud}/image/upload`, fields: { ...params, api_key: key, signature }, fileField: "file" };
    },
    // c_limit never upscales; f_auto/q_auto let Cloudinary pick the lightest format and quality per browser.
    urlTemplate: () => `https://res.cloudinary.com/${cloud}/image/upload/c_limit,w_{width},f_auto,q_auto/{id}`,
  };
}

/** Cloudinary's signature: the params sorted by name as `a=1&b=2`, then the secret, SHA-1 in hex. */
async function sign(params: Record<string, string>, secret: string): Promise<string> {
  const text = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text + secret));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
