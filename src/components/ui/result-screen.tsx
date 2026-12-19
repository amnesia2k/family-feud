"use client";

import Link from "next/link";
import { type ReactNode, useRef } from "react";
import { Confetti, countUp, gsap, MOTION_OK, SplitText, useGSAP } from "@/components/celebrate.tsx";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import { buttonClass } from "./button.tsx";
import { TEAM_STYLE, type TeamSlot } from "./team-palette.ts";
import { TeamShape } from "./team-shape.tsx";

/** How the game ended for this phone. */
export type ResultOutcome = "win" | "lose" | "tie";

/** One score box under the headline: "You", "Them", "1st"... */
export interface ResultScore {
  label: string;
  name: string;
  score: number;
  /** The team's palette slot, for its shape; leave out for a solo player. */
  slot?: TeamSlot;
}

interface ResultScreenProps {
  outcome: ResultOutcome;
  /** Your team's slot: a win fills the screen with its colour. */
  slot: TeamSlot;
  /** Your name, or your team's. */
  you: string;
  /** Who won, for the losing screen's line. */
  winner?: string;
  /** Two to four boxes, yours first. */
  scores: ResultScore[];
  /** Under the line on every outcome, e.g. "The host ended the game early." */
  note?: ReactNode;
  /** A bonus shown on the winning screen only (Survey Says' Fast Money). */
  extra?: ReactNode;
}

/**
 * Every game's end on a phone (Survey Says first, then all the others): a
 * big win in the team's colour with confetti, a quiet "So close!" for the
 * losers, or a tie. Choreographed with GSAP; reduced motion shows the final
 * layout with no movement.
 */
export function ResultScreen({ outcome, slot, you, winner, scores, note, extra }: ResultScreenProps) {
  const style = TEAM_STYLE[slot];
  const root = useRef<HTMLElement>(null);
  const hasExtra = !!extra;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);
        const title = SplitText.create(q(".r-title"), { type: "words,chars" });
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        if (outcome === "win") {
          tl.from(root.current, { filter: "brightness(1.8)", duration: 0.6, ease: "power2.out" })
            .from(q(".r-icon"), { y: -220, scale: 0.3, rotation: -40, opacity: 0, duration: 0.9, ease: "bounce.out" }, 0.1)
            .from(q(".r-pill"), { scale: 0, opacity: 0, duration: 0.45, ease: "back.out(3)" }, "-=0.3")
            .from(title.chars, { y: 70, rotationX: -90, opacity: 0, transformOrigin: "50% 100%", stagger: 0.035, duration: 0.6, ease: "back.out(2.2)" }, "-=0.2")
            .from(q(".r-sub"), { y: 16, opacity: 0, duration: 0.4 }, "-=0.25")
            .from(q(".r-box"), { y: 40, scale: 0.85, opacity: 0, stagger: 0.12, duration: 0.5, ease: "back.out(1.8)" }, "-=0.1")
            .add(countUp(q(".r-num")), "<");
          // GSAP warns about an empty target, so the bonus line animates only when there is one.
          if (hasExtra) tl.from(q(".r-extra"), { scale: 0.6, opacity: 0, duration: 0.5, ease: "elastic.out(1, 0.5)" }, "-=0.5");
          tl.from(q(".r-cta"), { y: 24, opacity: 0, duration: 0.4 }, "-=0.2")
            // Idle: the trophy keeps bobbing and the headline glints every few seconds.
            .to(q(".r-icon"), { y: -12, rotation: 4, duration: 0.8, ease: "sine.inOut", repeat: -1, yoyo: true }, ">")
            .to(title.chars, { color: themeColor("--color-accent"), stagger: { each: 0.04, yoyo: true, repeat: 1 }, duration: 0.18, repeat: -1, repeatDelay: 2.4 }, "<");
        } else if (outcome === "lose") {
          tl.from(root.current, { opacity: 0, duration: 0.6, ease: "power1.out" })
            .from(q(".r-icon"), { y: -60, opacity: 0, duration: 0.9, ease: "power2.out" }, 0.2)
            .from(q(".r-pill"), { opacity: 0, y: 8, duration: 0.5 }, "-=0.4")
            // The headline drops in heavy, then squashes a touch.
            .from(title.words, { y: -30, opacity: 0, stagger: 0.15, duration: 0.7, ease: "power4.in" }, "-=0.2")
            .to(q(".r-title"), { scaleY: 0.9, duration: 0.12, ease: "power1.out", yoyo: true, repeat: 1, transformOrigin: "50% 100%" })
            .from(q(".r-sub"), { opacity: 0, duration: 0.6 }, "-=0.1")
            .from(q(".r-box"), { y: 20, opacity: 0, stagger: 0.15, duration: 0.6 }, "-=0.3")
            .add(countUp(q(".r-num"), { duration: 1.6 }), "<")
            .from(q(".r-cta"), { y: 12, opacity: 0, duration: 0.5 }, "-=0.6")
            // Idle: a slow, glum sway.
            .fromTo(q(".r-icon"), { rotation: -3 }, { rotation: 3, y: 4, duration: 1.5, ease: "sine.inOut", repeat: -1, yoyo: true }, ">");
        } else {
          tl.from(q(".r-icon"), { scale: 0, rotation: -30, duration: 0.6, ease: "back.out(2.5)" })
            .to(q(".r-icon"), { rotation: 12, duration: 0.09, repeat: 5, yoyo: true, ease: "sine.inOut" })
            .from(title.chars, { scale: 0, opacity: 0, stagger: { each: 0.03, from: "center" }, duration: 0.45, ease: "back.out(2.5)" }, "-=0.2")
            .from(q(".r-sub"), { y: 12, opacity: 0, duration: 0.4 }, "-=0.2")
            .from(q(".r-box"), { y: 30, opacity: 0, stagger: 0.1, duration: 0.5, ease: "back.out(1.6)" }, "-=0.1")
            .add(countUp(q(".r-num")), "<")
            .from(q(".r-cta"), { y: 16, opacity: 0, duration: 0.4 }, "-=0.4");
        }
      });
    },
    { scope: root, dependencies: [outcome, hasExtra] },
  );

  const noteLine = note ? <span className="block text-base opacity-80">{note}</span> : null;

  if (outcome === "win") {
    return (
      <main ref={root} className={`relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-10 text-center ${style.fill}`}>
        <ModeToggle className="mode-toggle-floating" />
        <div className="phone-dots absolute inset-0" aria-hidden="true" />
        <Confetti colors={["var(--color-accent)", "var(--color-paper)", "var(--color-accent-soft)", style.edge]} />
        <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-4 [perspective:600px]">
          <span className="r-icon inline-block text-7xl" aria-hidden>
            🏆
          </span>
          <p className="r-pill phone-glass flex items-center gap-2 rounded-full px-4 py-1 text-sm font-bold tracking-[0.2em] uppercase">
            <TeamShape shape={style.shape} className="h-4 w-4" /> Champions
          </p>
          <h1 className="r-title font-display text-5xl leading-none font-bold">You won the game!</h1>
          <p className="r-sub text-lg opacity-90">
            Congratulations, <span className="font-bold">{you}</span>!{noteLine}
          </p>
          <ScoreBoxes scores={scores} onTeam />
          {extra && <p className="r-extra phone-glass rounded-full px-4 py-1 font-semibold">{extra}</p>}
          <PlayAgain variant="accent" />
        </div>
      </main>
    );
  }

  if (outcome === "lose") {
    return (
      <main ref={root} className="result-lose flex min-h-dvh flex-col items-center justify-center px-6 py-10 text-center">
        <ModeToggle className="mode-toggle-floating" />
        <div className="flex w-full max-w-sm flex-col items-center gap-4">
          <span className="r-icon inline-block text-7xl grayscale-[0.2]" aria-hidden>
            😔
          </span>
          <p className="r-pill rounded-full bg-surface-tint px-4 py-1 text-sm font-bold tracking-[0.2em] text-muted uppercase">Game over</p>
          <h1 className="r-title font-display text-5xl leading-none font-bold text-ink">So close!</h1>
          <p className="r-sub text-lg text-muted">
            {winner ? (
              <>
                <span className="font-bold text-ink">{winner}</span> won this time.{" "}
              </>
            ) : null}
            Better luck next game, {you}.{noteLine}
          </p>
          <ScoreBoxes scores={scores} />
          <PlayAgain variant="secondary" />
        </div>
      </main>
    );
  }

  return (
    <main ref={root} className="felt-table flex min-h-dvh flex-col items-center justify-center px-6 py-10 text-center">
      <ModeToggle className="mode-toggle-floating" />
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <span className="r-icon inline-block text-7xl" aria-hidden>
          🤝
        </span>
        <h1 className="r-title font-display text-5xl leading-none font-bold text-brand">It&apos;s a tie!</h1>
        <p className="r-sub text-lg text-muted">
          Nobody could pull ahead. What a game!{noteLine}
        </p>
        <ScoreBoxes scores={scores} />
        <PlayAgain variant="primary" />
      </div>
    </main>
  );
}

function PlayAgain({ variant }: { variant: "accent" | "secondary" | "primary" }) {
  return (
    <Link href="/join" className={`r-cta ${buttonClass(variant, "lg", "mt-2 w-full")}`}>
      Play another game
    </Link>
  );
}

function ScoreBoxes({ scores, onTeam = false }: { scores: ResultScore[]; onTeam?: boolean }) {
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      {scores.map((s, i) => {
        const style = s.slot ? TEAM_STYLE[s.slot] : null;
        return (
          <div key={i} className={`r-box rounded-[var(--radius-panel)] px-3 py-3 ${onTeam ? "phone-glass" : "border-2 border-line bg-paper text-ink"}`}>
            <div className={`flex items-center justify-center gap-1 text-xs font-bold tracking-wide uppercase ${onTeam ? "opacity-80" : "text-muted"}`}>
              {style && <TeamShape shape={style.shape} className={`h-3.5 w-3.5 ${onTeam ? "" : style.text}`} label={`${style.colour} ${style.shape}`} />}
              {s.label}
            </div>
            <div className="truncate font-semibold">{s.name}</div>
            <div className="r-num font-display text-4xl leading-none font-bold tabular">{s.score}</div>
          </div>
        );
      })}
    </div>
  );
}

/** A theme colour's current value; GSAP tweens real colours, not CSS variables. */
function themeColor(token: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || "#ffc23d";
}

/**
 * Win, lose or tie for one side, from ranks where ties share a place: a
 * shared first place is a tie, any other place a loss.
 */
export function outcomeFor(myRank: number, ranks: number[]): ResultOutcome {
  if (myRank !== 1) return "lose";
  return ranks.filter((r) => r === 1).length > 1 ? "tie" : "win";
}
