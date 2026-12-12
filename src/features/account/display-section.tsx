"use client";

import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef } from "react";
import { notify } from "@/components/toast.tsx";
import { applyLook } from "@/features/theme/look.ts";
import { setPreference, useMode, type ModePreference } from "@/features/theme/mode.ts";
import { DEFAULT_LOOK, HEADING_FONTS, PALETTES, TEXT_FONTS, type Look } from "@/platform/look.ts";
import { api } from "../../../convex/_generated/api";

const DISPLAY_TOAST = "display-settings";

const MODES: { id: ModePreference; label: string }[] = [
  { id: "system", label: "Follow this device" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

/** CSS font stacks for the samples, so each option shows itself whatever is picked. */
const HEADING_SAMPLE: Record<Look["headingFont"], string> = {
  bricolage: "var(--font-bricolage)",
  baloo: "var(--font-baloo)",
  lilita: "var(--font-lilita)",
};
const TEXT_SAMPLE: Record<Look["textFont"], string> = { "dm-sans": "var(--font-dm-sans)", nunito: "var(--font-nunito)" };

/**
 * Fonts and palette for the host's pages, TV board and guests' phones (saved
 * to their account, applied live), plus this device's light/dark mode (kept on
 * the device only).
 */
export function DisplaySection() {
  const me = useQuery(api.users.me);
  const saveLook = useMutation(api.users.setLook);
  const { preference } = useMode();
  const look = me?.look ?? DEFAULT_LOOK;
  const section = useRef<HTMLElement>(null);
  const loaded = me !== undefined;

  // "Display settings" in the sidebar links to #display, but the page renders
  // after the browser's own jump, so scroll once the section is on screen.
  useEffect(() => {
    if (loaded && window.location.hash === "#display") section.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [loaded]);

  async function choose(change: Partial<Look>) {
    const next = { ...look, ...change };
    // Show it straight away; the saved copy reaches the rooms a moment later.
    applyLook(next);
    try {
      await saveLook({ look: next });
      notify.success("Display updated", { id: DISPLAY_TOAST, description: "Your rooms use it too." });
    } catch {
      applyLook(look);
      notify.error("Couldn't save your display settings", { id: DISPLAY_TOAST, description: "Check the connection and try again." });
    }
  }

  const isDefault = look.headingFont === DEFAULT_LOOK.headingFont && look.textFont === DEFAULT_LOOK.textFont && look.palette === DEFAULT_LOOK.palette;

  return (
    <section ref={section} id="display" className="panel flex scroll-mt-24 flex-col gap-6" aria-labelledby="display-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="display-heading" className="panel-heading-sm">
            Display
          </h2>
          <p className="text-muted">Fonts and colours for your pages, your TV board and your guests&apos; phones.</p>
        </div>
        <button type="button" className="pill" disabled={!me || isDefault} onClick={() => choose(DEFAULT_LOOK)}>
          Reset to defaults
        </button>
      </div>

      <OptionGroup label="Heading font">
        {HEADING_FONTS.map((font) => (
          <Choice key={font.id} name="heading-font" checked={look.headingFont === font.id} disabled={!me} onSelect={() => choose({ headingFont: font.id })}>
            <span className="display-sample" style={{ fontFamily: HEADING_SAMPLE[font.id] }}>
              Survey Says
            </span>
            <span className="display-choice-label">
              {font.label}
              {font.id === DEFAULT_LOOK.headingFont && " (default)"}
            </span>
          </Choice>
        ))}
      </OptionGroup>

      <OptionGroup label="Text font">
        {TEXT_FONTS.map((font) => (
          <Choice key={font.id} name="text-font" checked={look.textFont === font.id} disabled={!me} onSelect={() => choose({ textFont: font.id })}>
            <span className="display-sample-text" style={{ fontFamily: TEXT_SAMPLE[font.id] }}>
              Scan the code on the TV and you&apos;re in.
            </span>
            <span className="display-choice-label">
              {font.label}
              {font.id === DEFAULT_LOOK.textFont && " (default)"}
            </span>
          </Choice>
        ))}
      </OptionGroup>

      <OptionGroup label="Colour theme">
        {PALETTES.map((palette) => (
          <Choice key={palette.id} name="palette" checked={look.palette === palette.id} disabled={!me} onSelect={() => choose({ palette: palette.id })}>
            <span className="display-swatches" data-swatch={palette.id} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="display-choice-label">
              {palette.label}
              {palette.id === DEFAULT_LOOK.palette && " (default)"}
            </span>
            <span className="text-sm text-muted">{palette.blurb}</span>
          </Choice>
        ))}
      </OptionGroup>

      <OptionGroup label="Light or dark (this device only)">
        {MODES.map((mode) => (
          <Choice key={mode.id} name="mode" checked={preference === mode.id} onSelect={() => setPreference(mode.id)} compact>
            <span className="display-choice-label">{mode.label}</span>
          </Choice>
        ))}
      </OptionGroup>
      <p className="-mt-3 text-sm text-muted">Everyone can also switch light or dark from the moon and sun button on any screen, games included.</p>
    </section>
  );
}

function OptionGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="label mb-2">{label}</legend>
      <div className="display-options">{children}</div>
    </fieldset>
  );
}

/** One radio option drawn as a card. */
function Choice({
  name,
  checked,
  disabled,
  compact,
  onSelect,
  children,
}: {
  name: string;
  checked: boolean;
  disabled?: boolean;
  compact?: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="display-choice" data-checked={checked} data-compact={compact || undefined}>
      <input type="radio" className="sr-only" name={name} checked={checked} disabled={disabled} onChange={onSelect} />
      {children}
    </label>
  );
}
