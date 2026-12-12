import type { ChangeEvent } from "react";

interface CodeTilesInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** Room codes are 5 characters (ROOM_CODE_LENGTH in convex/model/tokens.ts). */
  length?: number;
  autoFocus?: boolean;
  /** Read out with the label, e.g. "The 5 letters on the TV". */
  describedBy?: string;
}

/** Room codes are letters and digits; anything else (spaces, dashes) is dropped as it's typed. */
function cleanCode(raw: string, length: number) {
  return raw
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase()
    .slice(0, length);
}

/**
 * The room code typed into chunky letter tiles, matching the code on the TV.
 * One real input sits invisibly over the tiles, so typing, pasting,
 * autofill and screen readers all work as with any text field; the tiles
 * only draw what it holds. The parent renders the label for `id`.
 */
export function CodeTilesInput({ id, value, onChange, length = 5, autoFocus = false, describedBy }: CodeTilesInputProps) {
  const letters = Array.from({ length }, (_, i) => value[i] ?? "");
  const active = Math.min(value.length, length - 1);
  const full = value.length >= length;

  return (
    <div className="group relative mx-auto w-fit">
      <div className="flex gap-[clamp(0.3rem,2vw,0.6rem)]" aria-hidden="true">
        {letters.map((letter, i) => {
          const isActive = i === active;
          return (
            <span
              key={i}
              className={`relative grid h-[clamp(3.6rem,17vw,4.6rem)] w-[clamp(2.9rem,14vw,3.8rem)] place-items-center rounded-[var(--radius-control)] font-display text-[clamp(2rem,10vw,2.7rem)] leading-none font-bold transition-transform duration-[var(--duration-pop)] ease-[var(--ease-pop)] ${
                letter ? "-translate-y-0.5 bg-paper text-ink" : "bg-surface-tint text-muted"
              } ${isActive ? "group-focus-within:outline-4 group-focus-within:outline-offset-2 group-focus-within:outline-brand" : ""}`}
              style={{
                boxShadow: letter ? "inset 0 0 0 2px var(--color-ink), 0 var(--piece-edge) 0 var(--color-ink)" : "inset 0 0 0 2px var(--color-line), 0 var(--piece-edge) 0 var(--color-line)",
              }}
            >
              {letter}
              {isActive && !full && <span className="code-caret absolute bottom-[22%] h-[0.2rem] w-[38%] rounded-full bg-brand opacity-0 group-focus-within:opacity-100" />}
            </span>
          );
        })}
      </div>
      <input
        id={id}
        value={value}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(cleanCode(e.target.value, length))}
        maxLength={length}
        autoFocus={autoFocus}
        aria-describedby={describedBy}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        enterKeyHint="go"
        className="absolute inset-0 h-full w-full cursor-text rounded-[var(--radius-control)] bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
        style={{ fontSize: "16px" }}
      />
    </div>
  );
}
