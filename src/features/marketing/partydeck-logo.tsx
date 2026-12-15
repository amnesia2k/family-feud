interface PartyDeckLogoProps {
  /** Hide the word and show only the mark (small screens, favicons). */
  markOnly?: boolean;
  /** Extra classes for the word, e.g. to hide it visually on the narrowest phones. */
  wordClassName?: string;
  className?: string;
}

/** The PartyDeck mark: three game cards fanned out, dealt onto the table. */
export function PartyDeckLogo({ markOnly = false, className = "", wordClassName = "" }: PartyDeckLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
        <rect x="6" y="9" width="17" height="24" rx="4" transform="rotate(-16 14 21)" className="fill-team-2" />
        <rect x="17" y="9" width="17" height="24" rx="4" transform="rotate(16 26 21)" className="fill-accent" />
        <rect x="11.5" y="6" width="17" height="24" rx="4" className="fill-brand" />
        <path d="m20 12.5 1.9 4 4.4.5-3.3 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.3-3 4.4-.5Z" className="fill-on-brand" />
      </svg>
      {!markOnly && <span className={`font-display text-2xl leading-none font-bold tracking-tight ${wordClassName}`}>PartyDeck</span>}
      {markOnly && <span className="sr-only">PartyDeck</span>}
    </span>
  );
}
