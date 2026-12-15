import { IMAGE_FORMATS } from "../../src/platform/images.ts";
import { env } from "../_generated/server";
import type { ImageStore, SignedUpload } from "./images";

// Cloudinary as the image store. Uploads are signed here with the API secret,
// so the browser can send a file straight to Cloudinary without ever seeing
// the secret, and only in the shape we signed: our upload preset (its folder,
// no overwrites), picture formats only, and the public ID we picked, so every
// picture in the account is one we recorded and can clean up.
//
// Env (Convex, declared in convex.config.ts): CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.

/** The signed upload preset set up in the Cloudinary console (see docs/TODO.md › Images). */
const UPLOAD_PRESET = "partydeck_quiz";
/** The preset's folder. Depending on the account's folder mode Cloudinary may prefix it to the public ID. */
const PRESET_FOLDER = "partydeck/quiz";
/** Cloudinary's Admin API deletes at most this many public IDs per call. */
const DELETE_BATCH = 100;

export function cloudinaryImageStore(): ImageStore | null {
  const cloud = env.CLOUDINARY_CLOUD_NAME;
  const key = env.CLOUDINARY_API_KEY;
  const secret = env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return null;
  return {
    async signUpload(now: number, publicId: string): Promise<SignedUpload> {
      const params: Record<string, string> = {
        allowed_formats: IMAGE_FORMATS.join(","),
        public_id: publicId,
        timestamp: String(Math.floor(now / 1000)),
        upload_preset: UPLOAD_PRESET,
      };
      const signature = await sign(params, secret);
      return { url: `https://api.cloudinary.com/v1_1/${cloud}/image/upload`, fields: { ...params, api_key: key, signature }, fileField: "file" };
    },
    // c_limit never upscales; f_auto/q_auto let Cloudinary pick the lightest format and quality per browser.
    urlTemplate: () => `https://res.cloudinary.com/${cloud}/image/upload/c_limit,w_{width},f_auto,q_auto/{id}`,
    async deleteImages(publicIds: string[]): Promise<string[]> {
      // Each picture is asked for under both names it may have been stored as
      // (with or without the folder); the one that doesn't exist comes back
      // "not_found", which is harmless.
      const names = publicIds.flatMap((id) => [id, `${PRESET_FOLDER}/${id}`]);
      const answers: Record<string, string> = {};
      for (let i = 0; i < names.length; i += DELETE_BATCH) {
        Object.assign(answers, await deleteBatch(cloud, key, secret, names.slice(i, i + DELETE_BATCH)));
      }
      const gone = (name: string) => answers[name] === "deleted" || answers[name] === "not_found";
      return publicIds.filter((id) => gone(id) && gone(`${PRESET_FOLDER}/${id}`));
    },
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

/** One Admin API delete call. Resolves to Cloudinary's verdict per public ID ("deleted", "not_found", ...). */
async function deleteBatch(cloud: string, key: string, secret: string, names: string[]): Promise<Record<string, string>> {
  const query = names.map((n) => `public_ids[]=${encodeURIComponent(n)}`).join("&");
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/resources/image/upload?${query}`, {
    method: "DELETE",
    headers: { Authorization: `Basic ${btoa(`${key}:${secret}`)}` },
  });
  // Never echo the body: an auth failure would be logged with our request details.
  if (!res.ok) throw new Error(`Cloudinary delete failed with HTTP ${res.status}`);
  const body = (await res.json()) as { deleted?: Record<string, string> };
  return body.deleted ?? {};
}
