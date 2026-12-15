"use client";

import { useAction } from "convex/react";
import { useCallback, useState } from "react";
import { errorMessage } from "@/features/game/to-ack.ts";
import { IMAGE_MAX_BYTES, IMAGE_MAX_MB, IMAGE_MIME_TYPES, isImageId } from "@/platform/images.ts";
import { api } from "../../../convex/_generated/api";

export type UploadResult = { ok: true; id: string } | { ok: false; error: string };

/** Why a file can't be uploaded, checked before it leaves the phone; null when it's fine. */
export function fileProblem(file: File): string | null {
  if (!(IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) return "Use a PNG, JPEG, GIF or WebP picture.";
  if (file.size > IMAGE_MAX_BYTES) return `That picture is over ${IMAGE_MAX_MB} MB. Pick a smaller one.`;
  return null;
}

/**
 * Uploads one picture straight to the image store with a signed permission
 * from the server, and returns its image ID. The store re-checks the format,
 * and the pack schema re-checks the ID when the pack is saved.
 */
export function useImageUpload() {
  const sign = useAction(api.media.signUpload);
  const [busy, setBusy] = useState(false);

  const upload = useCallback(
    async (file: File): Promise<UploadResult> => {
      const problem = fileProblem(file);
      if (problem) return { ok: false, error: problem };
      setBusy(true);
      try {
        const signed = await sign({});
        const form = new FormData();
        for (const [k, v] of Object.entries(signed.fields)) form.append(k, String(v));
        form.append(signed.fileField, file);
        const res = await fetch(signed.url, { method: "POST", body: form });
        const body = (await res.json().catch(() => null)) as { public_id?: unknown; error?: { message?: string } } | null;
        if (!res.ok || !isImageId(body?.public_id)) return { ok: false, error: body?.error?.message ?? "The picture didn't upload. Try again." };
        return { ok: true, id: body.public_id };
      } catch (e) {
        return { ok: false, error: errorMessage(e, "The picture didn't upload. Check the connection and try again.") };
      } finally {
        setBusy(false);
      }
    },
    [sign],
  );

  return { upload, busy };
}
