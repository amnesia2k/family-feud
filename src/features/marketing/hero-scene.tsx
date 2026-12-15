import { TeamShape } from "@/components/ui/team-shape.tsx";
import type { TeamShapeName } from "@/components/ui/team-palette.ts";

/** The board on the illustrated TV: four answers out, four still hidden. */
const BOARD: { answer?: string; points?: number }[] = [
  { answer: "Jollof rice", points: 38 },
  { answer: "Fried rice", points: 21 },
  { answer: "Small chops", points: 14 },
  {},
  { answer: "Cake", points: 9 },
  {},
  {},
  {},
];

/** Team shapes floating around the scene, like counters scattered on the table. */
const FLOATERS: { shape: TeamShapeName; className: string; delay: string }[] = [
  { shape: "star", className: "left-[2%] top-[6%] h-10 w-10 text-accent", delay: "0s" },
  { shape: "triangle", className: "right-[4%] top-[2%] h-8 w-8 text-team-2", delay: "-1.2s" },
  { shape: "heart", className: "left-[-2%] bottom-[30%] h-7 w-7 text-team-8", delay: "-2.1s" },
  { shape: "diamond", className: "right-[-1%] bottom-[38%] h-9 w-9 text-team-4", delay: "-0.6s" },
  { shape: "circle", className: "left-[40%] top-[-3%] h-6 w-6 text-brand", delay: "-3s" },
];

function Phone({ team, label, shape, className }: { team: "brand" | "accent"; label: string; shape: TeamShapeName; className: string }) {
  const fill = team === "brand" ? "bg-brand text-on-brand" : "bg-accent text-on-accent";
  return (
    <div className={`absolute w-[27%] rounded-[1.6rem] bg-scene p-[3%] shadow-[0_24px_50px_-20px_rgb(0_0_0/0.55)] ${className}`}>
      <div className={`flex aspect-[9/17] flex-col items-center justify-between rounded-[1.15rem] px-[8%] py-[12%] ${fill}`}>
        <span className="flex items-center gap-1 font-display text-[clamp(0.55rem,1.1vw,0.8rem)] font-bold">
          <TeamShape shape={shape} className="h-3 w-3" /> {label}
        </span>
        <span className="grid aspect-square w-[78%] place-items-center rounded-full bg-paper font-display text-[clamp(0.75rem,1.8vw,1.35rem)] font-bold text-ink shadow-[0_6px_0_rgb(0_0_0/0.25)]">
          BUZZ
        </span>
        <span className="font-display text-[clamp(0.5rem,0.95vw,0.7rem)] font-semibold opacity-80">Tap first to answer</span>
      </div>
    </div>
  );
}

/**
 * The hero illustration: the TV showing a Survey Says board, with two team
 * phones in front. Built from the same tokens as the app, so it follows the
 * palette and mode. Decorative: the copy beside it says the same thing.
 */
export function HeroScene() {
  return (
    <div className="relative mx-auto aspect-[6/5] w-full max-w-xl" aria-hidden="true">
      {FLOATERS.map((f) => (
        <TeamShape key={f.shape} shape={f.shape} className={`hero-float absolute ${f.className}`} />
      ))}

      {/* The TV */}
      <div className="absolute top-[6%] left-[4%] w-[88%] -rotate-2 rounded-[1.6rem] bg-scene p-[2.2%] shadow-[0_30px_60px_-25px_rgb(0_0_0/0.6)]">
        <div className="rounded-[1.1rem] bg-scene-screen p-[4%]">
          <div className="mb-[4%] flex items-center justify-between">
            <span className="rounded-full bg-accent px-3 py-1 font-display text-[clamp(0.6rem,1.2vw,0.85rem)] font-bold text-on-accent">Round 2 · Double</span>
            <span className="font-display text-[clamp(0.6rem,1.2vw,0.85rem)] font-bold text-accent">Survey Says</span>
          </div>
          <p className="mb-[4%] text-center font-display text-[clamp(0.8rem,1.9vw,1.35rem)] leading-tight font-bold text-on-scene">Name a dish you&apos;ll always find at a party</p>
          <div className="grid grid-cols-2 gap-[3%]">
            {BOARD.map((tile, i) => (
              <div
                key={i}
                className={`flex h-[clamp(1.5rem,4.2vw,2.6rem)] items-center justify-between rounded-[0.55rem] px-[6%] font-display text-[clamp(0.55rem,1.25vw,0.9rem)] font-bold ${tile.answer ? "bg-brand text-on-brand" : "bg-on-scene/10 text-on-scene/70"}`}
              >
                {tile.answer ? (
                  <>
                    <span className="truncate">{tile.answer}</span>
                    <span className="rounded-md bg-black/20 px-1.5">{tile.points}</span>
                  </>
                ) : (
                  <span className="mx-auto grid h-[70%] aspect-square place-items-center rounded-full bg-on-scene/10">{i + 1}</span>
                )}
              </div>
            ))}
          </div>
          <div className="mt-[4%] flex items-center justify-between gap-1 font-display text-[clamp(0.6rem,1.3vw,0.95rem)] font-bold">
            <span className="truncate rounded-lg bg-brand px-[0.6em] py-[0.25em] text-on-brand">Aunties · 164</span>
            <span className="flex shrink-0 gap-1 text-strike">
              <span className="grid h-[1.6em] w-[1.6em] place-items-center rounded-md border-2 border-strike">✕</span>
              <span className="grid h-[1.6em] w-[1.6em] place-items-center rounded-md border-2 border-on-scene/15 text-on-scene/20">✕</span>
            </span>
            <span className="truncate rounded-lg bg-accent px-[0.6em] py-[0.25em] text-on-accent">Groomsmen · 120</span>
          </div>
        </div>
        <div className="mx-auto mt-[2%] h-2 w-1/4 rounded-full bg-scene-screen" />
      </div>

      <Phone team="brand" label="Aunties" shape="circle" className="bottom-[0%] left-[0%] -rotate-6" />
      <Phone team="accent" label="Groomsmen" shape="square" className="right-[0%] bottom-[2%] rotate-6" />
    </div>
  );
}
