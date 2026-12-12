"use client";

// GSAP pieces for the end-of-game screens (team phones and the TV board).
// Every timeline is built inside useGSAP, so it is reverted on unmount, and
// inside a "no-preference" matchMedia, so reduced-motion users get the final
// layout with no movement.

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, SplitText);

export { gsap, SplitText, useGSAP };

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

/** Counts each matched element's number up from 0. The DOM already holds the real value. */
export function countUp(targets: gsap.TweenTarget, vars: gsap.TweenVars = {}) {
  return gsap.from(targets, { textContent: 0, snap: { textContent: 1 }, duration: 1.2, ease: "power2.out", ...vars });
}

// Theme tokens, so confetti matches the host's palette in either mode
// (on-scene is the always-white token).
const BRAND = ["var(--color-accent)", "var(--color-on-scene)","var(--color-accent-soft)", "var(--color-brand-soft)", "var(--color-brand)"];

/**
 * Confetti: an opening burst from the middle that then settles into a
 * continuous rain. Purely decorative; hidden when motion is reduced.
 */
export function Confetti({ count = 44, colors = BRAND, size = 1, className = "" }: { count?: number; colors?: string[]; size?: number; className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const box = root.current!;
        const w = box.offsetWidth;
        const h = box.offsetHeight;
        const r = gsap.utils.random;
        gsap.utils.toArray<HTMLElement>(".confetti-bit", box).forEach((el, i) => {
          // Paper flutter, independent of the fall.
          gsap.to(el, { rotationX: 180, duration: r(0.35, 0.8), repeat: -1, yoyo: true, ease: "sine.inOut" });

          const tl = gsap.timeline({ delay: i < count / 2 ? 0 : r(0.2, 1.6) });
          if (i < count / 2) {
            // Burst: fly out and up from the centre, then drop off the bottom.
            tl.fromTo(
              el,
              { x: w / 2, y: h * 0.45, scale: 0, rotation: 0 },
              { x: w / 2 + r(-w * 0.55, w * 0.55), y: h * 0.45 - r(h * 0.1, h * 0.45), scale: 1, rotation: r(-360, 360), duration: r(0.6, 1), ease: "power3.out" },
            ).to(el, { y: h + 30, x: `+=${r(-60, 60)}`, rotation: `+=${r(180, 540)}`, duration: r(1.4, 2.4), ease: "power1.in" });
          }
          // Rain: re-randomised on every loop.
          tl.add(
            gsap.fromTo(
              el,
              { x: () => r(0, w), y: -30, scale: 1, rotation: () => r(0, 360) },
              { x: () => `+=${r(-70, 70)}`, y: h + 30, rotation: () => `+=${r(180, 720)}`, duration: () => r(2.6, 4.4), ease: "none", repeat: -1, repeatRefresh: true },
            ),
          );
        });
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className={`pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden ${className}`} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="confetti-bit absolute top-0 left-0 rounded-[2px] [transform:translateY(-40px)]"
          style={{ width: 9 * size, height: 15 * size, background: colors[i % colors.length], opacity: 0.95 }}
        />
      ))}
    </div>
  );
}
