"use client";

import { useConfirm } from "@/components/ui/confirm-dialog.tsx";
import { SiteIcon } from "@/components/site-icon";
import { Chip } from "@/components/ui/chip.tsx";
import { TeamBadge } from "@/components/ui/team-badge.tsx";
import { notify } from "@/components/toast.tsx";
import type { HostView } from "@/games/survey-says/views.ts";
import { CARD_CLASS, TEAM_SLOT, TEAMS, type Release } from "./console-types.ts";

/** Each team's phone: joined or not, live or idle, and a way to free it for another phone. */
export function TeamsCard({ view, release, bare = false }: { view: HostView; release: Release; bare?: boolean }) {
  const s = view.state;
  const [confirm, confirmDialog] = useConfirm();
  const joined = TEAMS.filter((t) => s.teams[t].claimed).length;
  const rows = (
    <ul className="flex flex-col gap-2">
      {TEAMS.map((t) => {
        const team = s.teams[t];
        const on = view.presence[t];
        return (
          <li key={t} className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border-2 border-line bg-paper py-2 pr-2 pl-3">
            <span className="flex min-w-0 flex-col items-start gap-1">
              <TeamBadge slot={TEAM_SLOT[t]} name={team.named === false ? "Not joined yet" : team.name} avatar={team.avatar} size="sm" />
              <span className="text-xs text-muted">Team {TEAM_SLOT[t]}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <Chip tone={team.claimed && on ? "success" : "neutral"}>{!team.claimed ? "No phone" : on ? "● Live" : "Idle"}</Chip>
              {team.claimed && (
                <button
                  type="button"
                  className="grid h-10 w-10 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-strike-tint hover:text-strike"
                  aria-label={`Release ${team.name}'s phone`}
                  onClick={async () => {
                    const ok = await confirm({
                      title: `Release ${team.name}'s phone?`,
                      body: "That phone stops being the team buzzer. Another phone can then join for this team with the room code.",
                      confirmLabel: "Release",
                    });
                    if (!ok) return;
                    const id = notify.loading(`Releasing ${team.name}'s phone…`);
                    const ack = await release(t);
                    if (ack.ok) notify.success(`${team.name}'s phone released`, { id, description: "Another phone can join for this team with the room code." });
                    else notify.error(ack.error ?? "Couldn't release the phone.", { id });
                  }}
                >
                  <SiteIcon name="close" className="h-4 w-4" />
                </button>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
  if (bare) {
    return (
      <div className="flex flex-col gap-2">
        {confirmDialog}
        <div className="font-display text-sm font-bold">Teams joined: {joined}/2</div>
        {rows}
      </div>
    );
  }
  return (
    <section className={CARD_CLASS}>
      {confirmDialog}
      <h3 className="flex items-center gap-2 font-display text-lg font-bold">
        <SiteIcon name="users" className="h-5 w-5" /> Teams ({joined}/2)
      </h3>
      {rows}
    </section>
  );
}
