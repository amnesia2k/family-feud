import { TeamShape } from "@/components/ui/team-shape.tsx";
import type { TeamShapeName } from "@/components/ui/team-palette.ts";

const SCATTER: { shape: TeamShapeName; className: string }[] = [
  { shape: "star", className: "left-[8%] top-[10%] h-10 w-10 text-accent" },
  { shape: "heart", className: "right-[10%] top-[16%] h-8 w-8 text-on-brand/35 [animation-delay:-1.4s]" },
  { shape: "triangle", className: "left-[14%] bottom-[18%] h-9 w-9 text-on-brand/30 [animation-delay:-2.2s]" },
  { shape: "diamond", className: "right-[16%] bottom-[12%] h-11 w-11 text-accent [animation-delay:-0.8s]" },
  { shape: "circle", className: "left-[46%] top-[4%] h-6 w-6 text-on-brand/40 [animation-delay:-3s]" },
];

/**
 * The left panel's picture: three game cards dealt onto the table (the board,
 * a buzzer phone and the trophy), drawn from theme tokens. Decorative.
 */
export function AuthArt() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[18rem] xl:max-w-[20rem]" aria-hidden="true">
      {SCATTER.map((s) => (
        <TeamShape key={s.shape} shape={s.shape} className={`hero-float absolute ${s.className}`} />
      ))}

      {/* Back left: the buzzer phone card */}
      <div className="absolute top-[20%] left-[6%] flex h-[58%] w-[40%] -rotate-12 flex-col items-center justify-between rounded-[1.4rem] bg-accent p-[5%] text-on-accent shadow-[0_8px_0_var(--color-accent-edge)]">
        <span className="flex items-center gap-1 font-display text-sm font-bold">
          <TeamShape shape="square" className="h-3.5 w-3.5" /> Groomsmen
        </span>
        <span className="grid aspect-square w-[72%] place-items-center rounded-full bg-paper font-display text-xl font-bold text-ink shadow-[0_6px_0_rgb(0_0_0/0.2)]">BUZZ</span>
        <span className="font-display text-xs font-bold opacity-80">Tap first!</span>
      </div>

      {/* Back right: the trophy card */}
      <div className="absolute top-[18%] right-[6%] flex h-[58%] w-[40%] rotate-12 flex-col items-center justify-center gap-3 rounded-[1.4rem] bg-team-2 p-[5%] text-on-team-2 shadow-[0_8px_0_var(--color-team-2-edge)]">
        <svg viewBox="0 0 24 24" className="h-16 w-16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
        </svg>
        <span className="font-display text-lg font-bold">Fast Money</span>
        <span className="rounded-full bg-on-team-2/15 px-3 py-0.5 font-display text-sm font-bold">200 to win</span>
      </div>

      {/* Front: the board card */}
      <div className="absolute top-[12%] left-1/2 w-[50%] -translate-x-1/2 rounded-[1.4rem] bg-scene p-[3.5%] shadow-[0_24px_50px_-20px_rgb(0_0_0/0.6)]">
        <div className="rounded-[1rem] bg-scene-screen p-[7%]">
          <p className="mb-3 text-center font-display text-sm font-bold text-accent">Survey Says</p>
          <div className="flex flex-col gap-1.5">
            {[
              ["Jollof rice", 38],
              ["Small chops", 21],
              ["Cake", 14],
            ].map(([answer, points]) => (
              <span key={answer} className="flex items-center justify-between rounded-md bg-brand px-2 py-1.5 font-display text-xs font-bold text-on-brand">
                {answer}
                <span className="rounded bg-black/20 px-1">{points}</span>
              </span>
            ))}
            {[4, 5].map((n) => (
              <span key={n} className="grid h-7 place-items-center rounded-md bg-on-scene/10 font-display text-xs font-bold text-on-scene/60">
                {n}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
