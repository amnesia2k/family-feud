import Link from "next/link";
import type { ReactNode } from "react";
import { SiteIcon } from "@/components/site-icon";
import { buttonClass } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { GameRulesButton } from "@/features/how-to-play/game-rules-button.tsx";
import { hasRules } from "@/features/how-to-play/game-rules.ts";
import type { GameInfo } from "./catalog.ts";

// Public: the /games page renders these without Clerk or Convex, so keep
// imports to plain components (no hooks that need a provider).

/**
 * One game in the public catalogue: what it is, how the room plays it and
 * what the host needs. Live games open their rules and lead to /host;
 * coming games say what they'll be.
 */
export function CatalogueCard({ game }: { game: GameInfo }) {
  const team = TEAM_STYLE[game.slot];
  const live = Boolean(game.setupHref);
  return (
    <article
      className={`flex h-full flex-col gap-4 rounded-[var(--radius-sheet)] border-2 bg-paper p-5 sm:p-6 ${live ? "border-line" : "border-dashed border-line"}`}
      style={live ? { boxShadow: "0 6px 0 var(--color-line)" } : undefined}
      aria-labelledby={`game-${game.id}`}
    >
      <div className="flex items-start gap-3">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-[var(--radius-control)] ${team.fill}`} style={{ boxShadow: `0 3px 0 ${team.edge}` }} aria-hidden="true">
          <TeamShape shape={team.shape} className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={`game-${game.id}`} className="font-display text-2xl leading-tight font-bold">
            {game.name}
          </h3>
          <p className="text-sm font-semibold text-muted">{game.players}</p>
        </div>
        {live ? <Chip tone="success">Live now</Chip> : <Chip>Coming soon</Chip>}
      </div>
      <p className="text-pretty">{game.pitch}</p>
      <dl className="flex flex-wrap gap-2 text-sm">
        <Fact label="Format">{game.formats}</Fact>
        {game.length && <Fact label="Length">{game.length}</Fact>}
      </dl>
      <dl className="grid gap-3 text-sm">
        <Detail label="Guests' phones">{game.phones}</Detail>
        <Detail label="The host">{game.hostNeeds}</Detail>
      </dl>
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        {live ? (
          <>
            {hasRules(game.id) && (
              <GameRulesButton gameId={game.id} className={buttonClass("secondary", "md")}>
                <SiteIcon name="book" className="h-5 w-5" /> How to play
              </GameRulesButton>
            )}
            <Link href="/host" className={buttonClass("primary", "md")}>
              <SiteIcon name="play" className="h-5 w-5" /> Host it
            </Link>
          </>
        ) : (
          <p className="font-display font-bold text-muted">Being built. Its rules arrive with it.</p>
        )}
      </div>
    </article>
  );
}

/** A short fact as a pill: "Format: Teams". */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full bg-surface-tint px-3 py-1">
      <dt className="font-display text-xs font-bold tracking-wide text-muted uppercase">{label}</dt>
      <dd className="font-display font-bold">{children}</dd>
    </div>
  );
}

/** A labelled sentence: who does what. */
function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-display text-xs font-bold tracking-wide text-muted uppercase">{label}</dt>
      <dd className="mt-0.5 text-pretty">{children}</dd>
    </div>
  );
}
