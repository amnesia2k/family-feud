import { TeamShape } from "@/components/ui/team-shape.tsx";
import type { TeamShapeName } from "@/components/ui/team-palette.ts";

const OCCASIONS: [string, TeamShapeName][] = [
  ["Weddings", "heart"],
  ["Birthdays", "star"],
  ["Office parties", "square"],
  ["Owambe", "diamond"],
  ["Family reunions", "circle"],
  ["Game nights", "bolt"],
  ["Church socials", "hexagon"],
  ["Bridal showers", "triangle"],
];

function Row({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul className="marquee-row flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden || undefined} inert={hidden || undefined}>
      {OCCASIONS.map(([label, shape]) => (
        <li key={label} className="flex items-center gap-3 font-display text-2xl font-bold whitespace-nowrap">
          <TeamShape shape={shape} className="h-5 w-5 text-on-accent/70" />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** Where PartyDeck gets played, scrolling past like a ticker. Pauses on hover and for reduced motion. */
export function OccasionMarquee() {
  // The tilt pushes the band's corners half a pixel past the screen edge, which
  // let phones scroll sideways; clip it horizontally (vertical stays visible for the edge shadow).
  return (
    <div className="overflow-x-clip">
      <div className="marquee -rotate-1 overflow-hidden bg-accent py-4 text-on-accent" style={{ boxShadow: "0 6px 0 var(--color-accent-edge)" }}>
        <div className="marquee-track flex w-max">
          <Row />
          <Row hidden />
        </div>
      </div>
    </div>
  );
}
