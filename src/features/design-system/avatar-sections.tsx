import { AvatarImage } from "@/components/ui/team-avatar.tsx";
import { AVATARS } from "@/platform/avatars.ts";
import { GallerySection, Specimen } from "./gallery-layout.tsx";

/** Sizes the avatars appear at: header and badge text, the picker, the TV. */
const SIZES = [
  { label: "Badges and headers (20px)", className: "text-xl" },
  { label: "Picker (30px)", className: "text-3xl" },
  { label: "TV stage (96px)", className: "text-[96px]" },
] as const;

/**
 * The 16 team avatars, drawn from our own Noto Color Emoji SVGs so every
 * device shows the same art (never the device's emoji). The picker and team
 * badges using them are in the Phone section.
 */
export function AvatarsSection() {
  return (
    <GallerySection id="avatars" title="Avatars" intro="Noto Color Emoji (Google, Apache 2.0), shipped as SVGs in public/emoji/noto so the TV and every phone show the same picture. Each is 1em square: the surrounding text size sets it.">
      {SIZES.map((size) => (
        <Specimen key={size.label} label={size.label} tone={size.label.startsWith("TV") ? "stage" : "paper"}>
          {(size.label.startsWith("TV") ? AVATARS.slice(0, 6) : AVATARS).map((a) => (
            <span key={a.id} className={size.className}>
              <AvatarImage id={a.id} label={a.label} />
            </span>
          ))}
        </Specimen>
      ))}
    </GallerySection>
  );
}
