"use client";

import { useRef, type KeyboardEvent } from "react";
import { AVATARS } from "@/platform/avatars.ts";
import { TEAM_STYLE, type TeamSlot } from "./team-palette.ts";
import { AvatarImage } from "./team-avatar.tsx";

/** Columns in the grid, so arrow keys can move up and down a row. */
const COLUMNS = 4;

interface AvatarPickerProps {
  /** The picked avatar's id, or null before one is picked. */
  value: string | null;
  onChange: (id: string) => void;
  /** The team's palette slot: the picked tile wears its colour. */
  slot: TeamSlot;
  /** The other team's avatar: shown, but can't be picked. */
  taken?: string | null;
  disabled?: boolean;
  label?: string;
}

/**
 * A team's avatar, picked from a grid of 16. It works as a radio group: one
 * tab stop, arrow keys to move, and the other team's pick is crossed out so
 * two teams never share a face on the TV.
 */
export function AvatarPicker({ value, onChange, slot, taken = null, disabled = false, label = "Team avatar" }: AvatarPickerProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const style = TEAM_STYLE[slot];
  const current = AVATARS.findIndex((a) => a.id === value);
  // The tab stop sits on the pick, or on the first open tile before a pick.
  const focusIndex = current >= 0 ? current : AVATARS.findIndex((a) => a.id !== taken);

  function move(from: number, step: number) {
    for (let i = 1; i <= AVATARS.length; i++) {
      const next = (from + step * i + AVATARS.length * COLUMNS) % AVATARS.length;
      if (AVATARS[next].id === taken) continue;
      onChange(AVATARS[next].id);
      refs.current[next]?.focus();
      return;
    }
  }

  function onKeyDown(e: KeyboardEvent, index: number) {
    const step = { ArrowRight: 1, ArrowDown: COLUMNS, ArrowLeft: -1, ArrowUp: -COLUMNS }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    move(index, step);
  }

  return (
    <div role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} className="grid grid-cols-4 gap-2">
      {AVATARS.map((a, i) => {
        const picked = a.id === value;
        const isTaken = a.id === taken;
        return (
          <button
            key={a.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={picked}
            aria-label={isTaken ? `${a.label} (the other team's)` : a.label}
            tabIndex={i === focusIndex ? 0 : -1}
            disabled={disabled || isTaken}
            onClick={() => onChange(a.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`relative grid aspect-square place-items-center rounded-[var(--radius-control)] border-2 text-3xl transition-transform duration-[var(--duration-quick)] active:translate-y-0.5 disabled:cursor-not-allowed ${
              picked ? `${style.fill} ${style.border}` : "border-line bg-paper text-ink"
            } ${isTaken ? "opacity-35" : ""}`}
            style={{ boxShadow: `0 3px 0 ${picked ? style.edge : "var(--color-line)"}` }}
          >
            <AvatarImage id={a.id} label="" className={isTaken ? "grayscale" : undefined} />
            {isTaken && <span aria-hidden="true" className="absolute inset-x-2 top-1/2 h-0.5 -rotate-45 rounded-full bg-muted" />}
          </button>
        );
      })}
    </div>
  );
}
