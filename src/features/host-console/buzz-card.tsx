import { SiteIcon } from "@/components/site-icon";
import { TEAM_STYLE } from "@/components/ui/team-palette.ts";
import { TeamBadge } from "@/components/ui/team-badge.tsx";
import { TeamShape } from "@/components/ui/team-shape.tsx";
import { faceoffAnswering } from "@/games/survey-says/types.ts";
import type { FaceoffState, GameState } from "@/games/survey-says/types.ts";
import { CARD_CLASS, TEAM_SLOT, TEAMS, teamName, type PanelProps } from "./console-types.ts";

/** The face-off in play right now (a round's, or Sudden Death's while undecided), or null. */
export function liveFaceoff(s: GameState): FaceoffState | null {
  if (s.stage === "faceoff") return s.round?.faceoff ?? null;
  if (s.stage === "suddenDeath" && !s.suddenDeath?.winner && !s.suddenDeath?.exhausted) return s.suddenDeath!.faceoff;
  return null;
}

/** Who buzzed first, plus the manual buzz fallback. Only on screen during a face-off. */
export function BuzzCard({ s, run }: PanelProps) {
  const fo = liveFaceoff(s);
  if (!fo) return null;
  const answering = faceoffAnswering(fo);
  if (fo.buzzed) {
    return (
      <section className={`${CARD_CLASS} !border-brand !bg-brand-wash`}>
        <h3 className="flex items-center gap-2 font-display text-lg font-bold">
          <SiteIcon name="bolt" className="h-5 w-5 text-brand" /> First buzzer
        </h3>
        <div className="flex flex-col items-center gap-2 text-center">
          <TeamBadge slot={TEAM_SLOT[fo.buzzed]} name={teamName(s, fo.buzzed)} size="lg" />
          {answering && <p className="text-sm text-muted">Tap the answer {teamName(s, answering)} gave on the board, or mark it a miss.</p>}
        </div>
        <button type="button" className="pill justify-center" onClick={() => run({ type: "openBuzzers" })}>
          Void this buzz and reopen
        </button>
      </section>
    );
  }
  return (
    <section className={CARD_CLASS}>
      <h3 className="flex items-center gap-2 font-display text-lg font-bold">
        <SiteIcon name="bolt" className="h-5 w-5" /> Buzz queue
      </h3>
      <p className={`rounded-[var(--radius-control)] px-3 py-3 text-center ${fo.open ? "bg-success-tint font-semibold text-success" : "bg-surface-tint text-muted"}`} role="status">
        {fo.open ? "● Buzzers open. Waiting for a buzz…" : fo.resets > 0 ? "Both missed. Rotate players, then reopen the buzzers." : "Waiting for you to open the buzzers…"}
      </p>
      <details className="text-sm">
        <summary className="cursor-pointer font-display font-bold text-brand">Phone trouble? Give the buzz manually</summary>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {TEAMS.map((t) => {
            const style = TEAM_STYLE[TEAM_SLOT[t]];
            return (
              <button key={t} type="button" className="pill min-w-0 justify-center" onClick={() => run({ type: "forceBuzz", team: t })}>
                <TeamShape shape={style.shape} className={`h-4 w-4 shrink-0 ${style.text}`} /> <span className="truncate">{teamName(s, t)}</span>
              </button>
            );
          })}
        </div>
      </details>
    </section>
  );
}
