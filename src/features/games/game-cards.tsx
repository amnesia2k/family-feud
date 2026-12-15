import Link from "next/link";
import { SiteIcon } from "@/components/site-icon";
import { Chip } from "@/components/ui/chip.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import type { GameInfo } from "@/features/games/catalog.ts";

/**
 * Games in catalogue order: Survey Says first. A game becomes playable the
 * moment it has a setup page (`setupHref` in catalog.ts), so new games join
 * the grid without touching this file.
 */
export function GameGrid({ games }: { games: GameInfo[] }) {
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {games.map((game) => (
        <li key={game.id}>{game.setupHref ? <LiveGameCard game={game} href={game.setupHref} /> : <ComingGameCard game={game} />}</li>
      ))}
    </ul>
  );
}

/** A game you can play tonight: the whole card is the way in. */
function LiveGameCard({ game, href }: { game: GameInfo; href: string }) {
  const team = TEAM_STYLE[game.slot];
  return (
    <Link
      href={href}
      className={`group relative flex h-full min-h-52 flex-col gap-2 overflow-hidden rounded-[var(--radius-sheet)] p-5 transition-transform duration-[var(--duration-quick)] hover:-translate-y-1 ${team.fill}`}
      style={{ boxShadow: `0 6px 0 ${team.edge}` }}
    >
      <TeamShape shape={team.shape} className="absolute -right-6 -bottom-6 h-28 w-28 opacity-20 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12" />
      <div className="relative flex items-center justify-between gap-2">
        <TeamShape shape={team.shape} className="h-7 w-7" />
        <span className="rounded-full bg-paper px-2.5 py-0.5 font-display text-xs font-bold text-ink">Live now</span>
      </div>
      <h3 className="relative mt-2 font-display text-2xl leading-tight font-bold">{game.name}</h3>
      <p className="relative text-sm text-pretty">{game.pitch}</p>
      <div className="relative mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
        <span className="font-display text-xs font-bold">{game.players}</span>
        <span className="flex items-center gap-1.5 rounded-[var(--radius-control)] bg-paper px-3 py-1.5 font-display text-sm font-bold text-ink">
          <SiteIcon name="play" className="h-4 w-4" /> Set up
        </span>
      </div>
    </Link>
  );
}

/** A game still being built: shown so hosts know what's coming, not clickable. */
function ComingGameCard({ game }: { game: GameInfo }) {
  const team = TEAM_STYLE[game.slot];
  return (
    <div className="flex h-full min-h-52 flex-col gap-2 rounded-[var(--radius-sheet)] border-2 border-dashed border-line bg-paper p-5">
      <div className="flex items-center justify-between gap-2">
        <span className={`grid h-10 w-10 place-items-center rounded-[var(--radius-control)] ${team.fill}`} style={{ boxShadow: `0 var(--piece-edge) 0 ${team.edge}` }}>
          <TeamShape shape={team.shape} className="h-5 w-5" />
        </span>
        <Chip>Coming soon</Chip>
      </div>
      <h3 className="mt-2 font-display text-lg leading-tight font-bold">{game.name}</h3>
      <p className="text-sm text-pretty text-muted">{game.pitch}</p>
      <p className="mt-auto pt-2 font-display text-xs font-bold text-muted">{game.players}</p>
    </div>
  );
}
