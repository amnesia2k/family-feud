"use client";

import { useId, useRef, type ClipboardEvent, type DragEvent } from "react";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { IMAGE_MAX_MB, IMAGE_MIME_TYPES } from "@/platform/images.ts";
import { CloudImage } from "./cloud-image.tsx";
import { useImageUpload } from "./use-image-upload.ts";

interface ImageFieldProps {
  value: string | null | undefined;
  onChange: (id: string | null) => void;
  /** What the picture is for ("Question picture"), for the button and screen readers. */
  label: string;
  disabled?: boolean;
  /** "wide" for covers and question pictures, "square" for a small picture answer. */
  shape?: "wide" | "square";
}

const FRAME: Record<NonNullable<ImageFieldProps["shape"]>, string> = {
  wide: "aspect-video w-full max-w-64",
  square: "h-20 w-20",
};

/**
 * Add, replace or remove one picture: tap to pick a file, drop one on it, or
 * paste one (copy a picture, click here, Ctrl/Cmd+V). Uploads go straight to
 * the image store; the field keeps only the image ID.
 */
export function ImageField({ value, onChange, label, disabled = false, shape = "wide" }: ImageFieldProps) {
  const { upload, busy } = useImageUpload();
  const input = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const off = disabled || busy;

  async function take(file: File | null | undefined) {
    if (!file || off) return;
    const r = await upload(file);
    if (r.ok) onChange(r.id);
    else notify.error(r.error, { id: "image-upload" });
  }

  function onPaste(e: ClipboardEvent) {
    const file = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
    if (!file) return;
    e.preventDefault();
    void take(file);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    void take(e.dataTransfer.files[0]);
  }

  return (
    <div className="flex flex-wrap items-center gap-3" onPaste={onPaste} onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <button
        type="button"
        disabled={off}
        onClick={() => input.current?.click()}
        aria-label={value ? `Replace ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}
        aria-describedby={hintId}
        aria-busy={busy}
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-[var(--radius-control)] border-2 border-dashed border-line bg-surface-tint text-muted transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-60 ${FRAME[shape]}`}
      >
        {value ? (
          <CloudImage id={value} width="thumb" alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 p-2 text-center text-xs font-semibold">
            <SiteIcon name="plus" className="h-5 w-5" />
            {shape === "wide" && label}
          </span>
        )}
        {busy && <span className="absolute inset-0 grid place-items-center bg-paper/80 text-xs font-bold text-ink">Uploading…</span>}
      </button>
      <input
        ref={input}
        type="file"
        accept={IMAGE_MIME_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          void take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="flex min-w-0 flex-col gap-1">
        <p id={hintId} className={`text-xs text-muted ${shape === "square" ? "sr-only" : ""}`}>
          PNG, JPEG, GIF or WebP, up to {IMAGE_MAX_MB} MB. Tap to pick, or paste or drop one here.
        </p>
        {value && !disabled && (
          <button type="button" className="self-start text-sm font-semibold text-strike hover:underline" onClick={() => onChange(null)}>
            Remove {shape === "square" ? "" : label.toLowerCase()}
          </button>
        )}
      </div>
    </div>
  );
}
