"use client";

import { type ReactNode, useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/components/celebrate.tsx";
import { SiteIcon } from "@/components/site-icon";
import { Celebration } from "./celebration.tsx";
import { Podium, type PodiumEntry } from "./podium.tsx";
import { TEAM_STYLE, type TeamSlot } from "./team-palette.ts";
import { TeamShape } from "./team-shape.tsx";

/** Adds a game's own lines (Survey Says' Fast Money tally) to the end of the reveal. */
export type ExtraReveal = (tl: gsap.core.Timeline, q: (selector: string) => Element[]) => void;

interface FinalStageProps {
  /** The winner, or null for a tie: no confetti then, and "It's a tie!". */
  winner: { slot: TeamSlot; name: string } | null;
  podium: PodiumEntry[];
  podiumClassName?: string;
  /** Under the podium: Fast Money, or everyone else's place. */
  children?: ReactNode;
  /** Animates the children; called after the winner's name lands. */
  extraReveal?: ExtraReveal;
  /** Changes when the children change shape, so the reveal plays again (a function would replay it every render). */
  revealKey?: string;
}

/**
 * Every game's end on the TV (Survey Says first, then all the others): the
 * title slams in, confetti and a flash in the winner's colour, a shine
 * across their name, then the podium. Sizes itself in cqh, so the parent
 * must be a size container.
 */
export function FinalStage({ winner, podium, podiumClassName = "w-[60cqw] max-h-[52cqh]", children, extraReveal, revealKey = "" }: FinalStageProps) {
  const root = useRef<HTMLDivElement>(null);
  const hasWinner = winner !== null;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from(q(".f-icon"), { yPercent: -300, scale: 0.4, rotation: -30, opacity: 0, duration: 0.9, ease: "bounce.out" })
          .from(q(".f-label"), { letterSpacing: "1em", opacity: 0, duration: 0.6 }, "-=0.3")
          .from(q(".f-name"), { scale: 2.4, opacity: 0, duration: 0.55, ease: "expo.out" }, "-=0.2")
          // A little camera shake as the name lands.
          .to(root.current, { x: 10, duration: 0.05, repeat: 5, yoyo: true, ease: "none" }, "-=0.35")
          .set(root.current, { x: 0 });
        // A tie has no shine, and GSAP warns about every empty target.
        if (hasWinner) tl.fromTo(q(".f-shine"), { xPercent: 0, opacity: 1 }, { xPercent: 600, duration: 0.8, ease: "power2.inOut" }, "-=0.1");
        extraReveal?.(tl, q);
        // Idle: the trophy floats and a shine crosses the name every few seconds.
        tl.to(q(".f-icon"), { yPercent: -12, rotation: 6, duration: 1, ease: "sine.inOut", repeat: -1, yoyo: true });
        if (hasWinner) tl.fromTo(q(".f-shine"), { xPercent: 0, opacity: 1 }, { xPercent: 600, duration: 0.9, ease: "power2.inOut", repeat: -1, repeatDelay: 3.5 }, "<");
      });
    },
    { scope: root, dependencies: [hasWinner, revealKey] },
  );

  const style = winner ? TEAM_STYLE[winner.slot] : null;
  return (
    <div ref={root} className="relative flex h-full w-full flex-col items-center justify-between gap-[2cqh] text-center">
      {winner && <Celebration slot={winner.slot} />}
      <div className="relative flex flex-col items-center gap-[1.4cqh]">
        <span className="flex items-center gap-[1.6cqh]">
          <span className="f-icon grid h-[7cqh] w-[7cqh] place-items-center rounded-full bg-accent text-on-accent" style={{ boxShadow: "0 0.6cqh 0 var(--color-accent-edge)" }} aria-hidden>
            <SiteIcon name="trophy" className="h-[4.4cqh] w-[4.4cqh]" />
          </span>
          <span className="f-label text-[3.2cqh] font-bold tracking-[0.2em] text-on-scene/75 uppercase">{winner ? "Winners" : "Game over"}</span>
        </span>
        {winner && style ? (
          <span
            className={`f-name relative flex max-w-[80cqw] items-center gap-[2.4cqh] overflow-hidden rounded-[2.4cqh] px-[4cqh] py-[1.2cqh] font-display text-[8.4cqh] leading-tight font-bold break-words ${style.fill}`}
            style={{ boxShadow: `0 1cqh 0 ${style.edge}` }}
          >
            <TeamShape shape={style.shape} className="h-[7cqh] w-[7cqh] shrink-0" label={`${style.colour} ${style.shape}`} />
            {winner.name}
            {/* Light sweep across the winner's name. */}
            <span className="f-shine pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-on-scene/40 opacity-0" aria-hidden />
          </span>
        ) : (
          <span className="f-name relative font-display text-[8.4cqh] leading-tight font-bold">It&apos;s a tie!</span>
        )}
      </div>
      <Podium entries={podium} className={`relative min-h-0 flex-1 ${podiumClassName}`} />
      {children}
    </div>
  );
}
