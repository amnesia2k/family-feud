"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { HEADING_FONTS, normalizeLook, PALETTES, TEXT_FONTS, type Look } from "@/platform/look.ts";
import { paintLook } from "./look.ts";
import { setPreference, useMode } from "./mode.ts";

/**
 * The look previewed on a dev page (/fixtures, /dev/components). It lives in
 * the URL (?palette=&heading=&text=) so a link reproduces it exactly, and it is
 * painted on the page only, so previewing never changes the device's saved look.
 */
export function usePreviewLook(): Look {
  const params = useSearchParams();
  const look = normalizeLook({ palette: params.get("palette"), headingFont: params.get("heading"), textFont: params.get("text") });
  const lookKey = `${look.palette}|${look.headingFont}|${look.textFont}`;
  useEffect(() => {
    paintLook(look);
    // `lookKey` captures every field of the look.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookKey]);
  return look;
}

/**
 * Switch palette, mode and fonts to check every fixture in all four
 * palette × mode combinations. The look is painted on this page only;
 * light/dark uses the real per-device toggle.
 */
export function ThemePreviewControls({ look, onChange }: { look: Look; onChange: (patch: Record<string, string>) => void }) {
  const { mode } = useMode();
  return (
    <div className="flex flex-col gap-2">
      <div className="label">Theme</div>
      <Segment items={PALETTES} value={look.palette} onPick={(palette) => onChange({ palette })} />
      <Segment
        items={[
          { id: "light", label: "Light" },
          { id: "dark", label: "Dark" },
        ]}
        value={mode}
        onPick={(m) => setPreference(m === "dark" ? "dark" : "light")}
      />
      <Segment items={HEADING_FONTS} value={look.headingFont} onPick={(heading) => onChange({ heading })} />
      <Segment items={TEXT_FONTS} value={look.textFont} onPick={(text) => onChange({ text })} />
    </div>
  );
}

function Segment({ items, value, onPick }: { items: readonly { id: string; label: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.id === value}
          className={`rounded-lg px-2 py-1 text-xs font-semibold ${item.id === value ? "bg-brand text-on-brand" : "border border-line hover:bg-surface-tint"}`}
          onClick={() => onPick(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

