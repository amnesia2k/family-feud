"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ThemePreviewControls, usePreviewLook } from "@/features/theme/theme-preview.tsx";
import { BrandKitSection, ColourSection, TypeSection } from "./token-sections.tsx";
import { PhoneSections } from "./phone-sections.tsx";
import { StageSections } from "./stage-sections.tsx";
import { AvatarsSection } from "./avatar-sections.tsx";
import { EventSection } from "./event-sections.tsx";
import { LibrarySection } from "./library-sections.tsx";
import { ButtonsSection, FormsSection, GamePiecesSection, IdentitySection, MotionSection, TeamsSection } from "./component-sections.tsx";

const SECTIONS = [
  ["colour", "Colour"],
  ["type", "Typography"],
  ["brand-kit", "Brand kit"],
  ["buttons", "Buttons and chips"],
  ["teams", "Teams"],
  ["identity", "Identity"],
  ["game", "Game pieces"],
  ["forms", "Forms and empty states"],
  ["avatars", "Avatars"],
  ["library", "Game library"],
  ["events", "Event Mode"],
  ["motion", "Motion"],
  ["stage", "Stage (TV)"],
  ["phone", "Phone"],
] as const;

/**
 * Every token and UI component in every state, with real copy. If it isn't on
 * this page, it isn't part of the system: add each new component here in the
 * same change. Board and phone states live on /fixtures.
 */
export function ComponentsGallery() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const look = usePreviewLook();

  const setParams = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) next.set(k, v);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  return (
    <main className="grid min-h-dvh lg:grid-cols-[15rem_1fr]">
      <aside className="scroll-area flex flex-col gap-5 border-b-2 border-line bg-paper p-4 text-sm lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r-2 lg:border-b-0">
        <div>
          <p className="font-display text-xl font-bold">Components</p>
          <p className="text-muted">PartyDeck design system</p>
        </div>
        <nav className="flex flex-wrap gap-1 lg:flex-col" aria-label="Sections">
          {SECTIONS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="rounded-lg px-2 py-1.5 hover:bg-surface-tint">
              {label}
            </a>
          ))}
          <Link href="/fixtures" className="rounded-lg px-2 py-1.5 font-semibold text-brand hover:bg-surface-tint">
            Board and phone fixtures →
          </Link>
        </nav>
        <ThemePreviewControls look={look} onChange={setParams} />
      </aside>
      <div className="flex min-w-0 flex-col gap-14 p-5 sm:p-8">
        <ColourSection lookKey={`${look.palette}|${look.headingFont}|${look.textFont}`} />
        <TypeSection />
        <BrandKitSection />
        <ButtonsSection />
        <TeamsSection />
        <IdentitySection />
        <GamePiecesSection />
        <FormsSection />
        <AvatarsSection />
        <LibrarySection />
        <EventSection />
        <MotionSection />
        <StageSections />
        <PhoneSections />
      </div>
    </main>
  );
}
