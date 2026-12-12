import { AVATARS } from "@/platform/avatars.ts";
import { GallerySection, Specimen } from "./gallery-layout.tsx";

// A side-by-side of emoji styles for the team avatars, to choose one. The
// device's own emoji differ per phone (Windows, Apple, Android), so the TV
// and the phones never match; Noto and Twemoji ship as our own SVGs
// (public/emoji/, licences in public/emoji/LICENSES.md).

type Style = { id: "device" | "noto" | "twemoji"; name: string; note: string };

const STYLES: Style[] = [
  { id: "device", name: "Current: this device's emoji", note: "Looks different on every phone, laptop and TV." },
  { id: "noto", name: "Noto Color Emoji (Google)", note: "Apache 2.0, no credit needed. About 8 KB per avatar." },
  { id: "twemoji", name: "Twemoji", note: "CC BY 4.0: needs a visible credit. About 4 KB per avatar." },
];

/** Avatars shown in the TV and small-size rows, so the rows stay short. */
const SAMPLE = AVATARS.slice(0, 6);

function Glyph({ style, avatar, size }: { style: Style["id"]; avatar: (typeof AVATARS)[number]; size: string }) {
  if (style === "device") {
    return (
      <span role="img" aria-label={avatar.label} className="leading-none" style={{ fontSize: size }}>
        {avatar.emoji}
      </span>
    );
  }
  // Static SVGs from /public: nothing for next/image to optimise.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/emoji/${style}/${avatar.id}.svg`} alt={avatar.label} width={64} height={64} style={{ width: size, height: size }} />;
}

export function EmojiStylesSection() {
  return (
    <GallerySection id="emoji" title="Emoji styles" intro="The 16 team avatars in each style, at picker size, at the small size used in headers and badges, and on the dark TV stage. Pick one and the others go.">
      <div className="grid gap-4 xl:grid-cols-3">
        {STYLES.map((s) => (
          <div key={s.id} className="flex flex-col gap-3">
            <div>
              <h3 className="font-display text-xl font-bold">{s.name}</h3>
              <p className="text-sm text-muted">{s.note}</p>
            </div>
            <Specimen label="Avatar picker (48px)">
              <div className="grid grid-cols-4 gap-2">
                {AVATARS.map((a) => (
                  <span key={a.id} className="grid h-16 w-16 place-items-center rounded-[var(--radius-control)] border-2 border-line bg-surface-tint" title={a.label}>
                    <Glyph style={s.id} avatar={a} size="48px" />
                  </span>
                ))}
              </div>
            </Specimen>
            <Specimen label="Headers and badges (20px)">
              {SAMPLE.map((a) => (
                <span key={a.id} className="flex items-center gap-1.5 rounded-full bg-surface-tint py-1 pr-3 pl-1.5 text-sm font-semibold">
                  <Glyph style={s.id} avatar={a} size="20px" />
                  {a.label}
                </span>
              ))}
            </Specimen>
            <Specimen label="TV stage (96px)" tone="stage">
              {SAMPLE.slice(0, 3).map((a) => (
                <Glyph key={a.id} style={s.id} avatar={a} size="96px" />
              ))}
            </Specimen>
          </div>
        ))}
      </div>
    </GallerySection>
  );
}
