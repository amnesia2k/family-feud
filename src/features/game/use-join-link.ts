"use client";

import { useEffect, useState } from "react";

export interface JoinLink {
  code: string;
  joinUrl: string;
  qrSvg: string;
}

/** The join link and QR code for a room code, or null until loaded (or if it fails). */
export function useJoinLink(code: string | null | undefined): JoinLink | null {
  const [link, setLink] = useState<JoinLink | null>(null);
  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    fetch(`/join-link/${encodeURIComponent(code)}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<JoinLink>) : null))
      .then((l) => !cancelled && setLink(l))
      .catch(() => !cancelled && setLink(null));
    return () => {
      cancelled = true;
    };
  }, [code]);
  return link;
}
