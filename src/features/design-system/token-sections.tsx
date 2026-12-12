"use client";

import { useEffect, useRef } from "react";
import { TEAM_SLOTS, TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { useMode } from "@/features/theme/mode.ts";
import { GallerySection, Specimen } from "./gallery-layout.tsx";

const COLOUR_GROUPS: { title: string; tokens: [token: string, use: string][] }[] = [
  {
    title: "Brand",
    tokens: [
      ["brand", "Primary buttons, links, Team A"],
      ["brand-edge", "Piece edge under brand"],
      ["brand-soft", "Hover borders, scrollbar"],
      ["brand-tint", "Brand chips, icon wells"],
      ["on-brand", "Text on brand"],
    ],
  },
  {
    title: "Accent",
    tokens: [
      ["accent", "Highlights, Team B, selection"],
      ["accent-edge", "Piece edge under accent"],
      ["accent-ink", "Accent text on paper"],
      ["accent-tint", "Accent chips"],
      ["on-accent", "Text on accent"],
    ],
  },
  {
    title: "Surfaces and text",
    tokens: [
      ["canvas", "Page background"],
      ["paper", "Cards, panels, inputs"],
      ["surface-tint", "Hover and quiet fills"],
      ["stage", "TV board background"],
      ["on-stage", "Text on the stage"],
      ["ink", "Body text"],
      ["muted", "Secondary text"],
      ["line", "Borders and dividers"],
    ],
  },
  {
    title: "Feedback",
    tokens: [
      ["success", "Correct, live, saved"],
      ["success-tint", "Success chips"],
      ["strike", "Strikes, errors, danger"],
      ["strike-tint", "Error chips"],
    ],
  },
];

/** A swatch that prints the token's current value, which changes with palette and mode. */
function Swatch({ token, use, refreshKey }: { token: string; use: string; refreshKey: string }) {
  const value = useRef<HTMLElement>(null);
  useEffect(() => {
    // Written straight to the DOM: the value only exists once the theme is painted.
    if (value.current) value.current.textContent = getComputedStyle(document.documentElement).getPropertyValue(`--color-${token}`).trim();
  }, [token, refreshKey]);
  return (
    <div className="flex items-center gap-3">
      <span className="h-12 w-12 shrink-0 rounded-[var(--radius-control)] border border-line" style={{ background: `var(--color-${token})` }} />
      <span className="min-w-0 text-sm">
        <code className="font-bold">{token}</code> <code ref={value} className="text-muted" />
        <span className="block text-muted">{use}</span>
      </span>
    </div>
  );
}

export function ColourSection({ lookKey }: { lookKey: string }) {
  const { mode } = useMode();
  const refreshKey = `${lookKey}|${mode}`;
  return (
    <GallerySection id="colour" title="Colour" intro="Tokens only: components never use raw colours, so every screen follows the host's palette and this device's mode. Switch them in the sidebar.">
      {COLOUR_GROUPS.map((group) => (
        <Specimen key={group.title} label={group.title}>
          <div className="grid w-full gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {group.tokens.map(([token, use]) => (
              <Swatch key={token} token={token} use={use} refreshKey={refreshKey} />
            ))}
          </div>
        </Specimen>
      ))}
      <Specimen label="Team palette: a colour and a shape per team, the same in every mode">
        <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
          {TEAM_SLOTS.map((slot) => {
            const team = TEAM_STYLE[slot];
            return (
              <div key={slot} className={`flex items-center gap-2 rounded-[var(--radius-control)] p-3 font-display font-bold ${team.fill}`} style={{ boxShadow: `0 var(--piece-edge) 0 ${team.edge}` }}>
                <TeamShape shape={team.shape} className="h-6 w-6" />
                <span>
                  {slot}. {team.colour}
                  <span className="block text-xs font-semibold opacity-80">{team.shape}</span>
                </span>
              </div>
            );
          })}
        </div>
      </Specimen>
    </GallerySection>
  );
}

export function TypeSection() {
  return (
    <GallerySection id="type" title="Typography" intro="A chunky display face for headings, scores and the TV, and a calm text face for reading. The host picks both in Display settings.">
      <Specimen label="Display face (var(--font-display))">
        <div className="flex flex-col gap-2">
          <p className="font-display text-6xl leading-none font-bold">Survey says!</p>
          <p className="font-display text-4xl font-bold">Name something you bring to a wedding</p>
          <p className="font-display text-2xl font-bold">Round 2 · Double points</p>
          <p className="font-display text-5xl font-bold tabular">0123456789</p>
        </div>
      </Specimen>
      <Specimen label="Text face (var(--font-sans))">
        <div className="flex max-w-2xl flex-col gap-2">
          <p className="text-xl text-pretty">Two teams, one board, and a room full of people shouting answers at the TV.</p>
          <p className="text-pretty">
            Guests scan the QR code on the big screen and their phone becomes the team&apos;s buzzer. No app, no account. <a href="#type" className="font-semibold text-brand underline underline-offset-2">An inline link</a> sits in the text like this.
          </p>
          <p className="text-sm text-muted">Practice counts: written for rehearsal, not from a real survey.</p>
        </div>
      </Specimen>
    </GallerySection>
  );
}

export function BrandKitSection() {
  return (
    <GallerySection id="brand-kit" title="Brand kit" intro="The details people notice without knowing why: highlight colour, focus rings, scrollbars and form controls.">
      <Specimen label="Selection: highlight this sentence">
        <p className="max-w-xl">Select any text to see the brand highlight: accent behind, its own readable text colour on top.</p>
      </Specimen>
      <div className="grid gap-4 md:grid-cols-2">
        <Specimen label="Focus ring on paper (press Tab)">
          <button type="button" className="btn-secondary">Focus me</button>
          <a href="#brand-kit" className="font-semibold text-brand underline">A link</a>
        </Specimen>
        <Specimen label="Focus ring on the stage" tone="stage">
          <button type="button" className="btn-accent">Focus me</button>
        </Specimen>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Specimen label="Scroll area (menus, drawers)">
          <div className="scroll-area h-28 w-full overflow-y-auto rounded-[var(--radius-control)] border border-line p-3 text-sm">
            {["Bring a gift", "Dance", "Cry", "Eat jollof", "Take photos", "Find your seat", "Sign the guest book", "Toast the couple", "Catch the bouquet", "Spray money"].map((line, i) => (
              <p key={line}>
                {i + 1}. {line}
              </p>
            ))}
          </div>
        </Specimen>
        <Specimen label="Form controls take the brand colour">
          <label className="flex items-center gap-2">
            <input type="checkbox" defaultChecked /> Sound on
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="dk-radio" defaultChecked /> TV Classic
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="dk-radio" /> Party
          </label>
          <input type="range" aria-label="Volume" defaultValue={60} />
        </Specimen>
      </div>
    </GallerySection>
  );
}
