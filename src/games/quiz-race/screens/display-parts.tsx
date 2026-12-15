"use client";

import { TeamShape } from "@/components/ui/team-shape.tsx";
import { CloudImage } from "@/features/media/cloud-image.tsx";
import type { DisplayView, PlayerRow, TeamRow } from "../views.ts";
import { optionStyle, OptionMark, PlayerFace, teamName, teamStyle } from "./quiz-parts.tsx";

// The TV's building blocks for Quiz Race. Sized in vh so they read the same
// on any TV, and only drawn from the display view (no answer key while open).

/** Most player chips the lobby shows before "+N more". */
const LOBBY_CHIPS = 40;

export function LobbyPlayers({ players, mode }: { players: PlayerRow[]; mode: DisplayView["mode"] }) {
  if (players.length === 0) return <p className="text-[3vh] text-on-scene/70">Waiting for players…</p>;
  const shown = players.slice(0, LOBBY_CHIPS);
  return (
    <div className="flex flex-col gap-[1.5vh]">
      <p className="font-display text-[3.4vh] font-bold">
        {players.length} player{players.length === 1 ? "" : "s"} in
      </p>
      <ul className="flex flex-wrap gap-[1.2vh]" aria-label="Players">
        {shown.map((p) => (
          <li key={p.id} className="flex items-center gap-[1vh] rounded-full bg-on-scene/10 py-[0.5vh] pr-[2vh] pl-[0.5vh] text-[2.4vh] font-semibold">
            <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-[4.6vh] w-[4.6vh] text-[2.8vh]" />
            {p.name}
            {mode === "teams" && p.team !== null && <TeamMark team={p.team} className="h-[3.4vh] w-[3.4vh]" />}
          </li>
        ))}
        {players.length > shown.length && <li className="self-center text-[2.4vh] text-on-scene/70">+{players.length - shown.length} more</li>}
      </ul>
    </div>
  );
}

/** A team's shape on its colour. */
export function TeamMark({ team, className }: { team: number; className: string }) {
  const style = teamStyle(team);
  return (
    <span className={`grid shrink-0 place-items-center rounded-full ${style.fill} ${className}`}>
      <TeamShape shape={style.shape} className="h-[60%] w-[60%]" label={teamName(team)} />
    </span>
  );
}

/** 2-Step Join: the shapes guests tap on their phone, in order, before they can play. */
export function JoinPattern({ pattern, pending }: { pattern: number[]; pending: number }) {
  return (
    <div className="flex flex-col gap-[1.2vh] rounded-[2vh] bg-on-scene/[0.08] p-[2vh]">
      <p className="font-display text-[2.6vh] font-bold">2-Step Join: tap these on your phone, in order</p>
      <ol className="flex gap-[1.6vh]" aria-label="Join pattern">
        {pattern.map((n, i) => (
          <li key={i}>
            <OptionMark index={n} className="h-[8vh] w-[8vh]" iconClassName="h-[5vh] w-[5vh]" />
          </li>
        ))}
      </ol>
      {pending > 0 && <p className="text-[2.2vh] text-on-scene/75">{pending} still joining…</p>}
    </div>
  );
}

/** The answers in a grid, each a colour and shape with its text and picture. After the reveal the right ones stay lit. */
export function OptionGrid({ view, compact = false }: { view: DisplayView; compact?: boolean }) {
  if (!view.question) return null;
  const q = view.question;
  const revealed = view.correct !== null;
  return (
    <ol className={`grid min-h-0 grid-cols-2 gap-[2vh] ${compact ? "" : "flex-1"}`}>
      {q.options.map((option, i) => {
        const style = optionStyle(i);
        const right = view.correct?.includes(i) ?? false;
        const image = q.optionImages[i];
        return (
          <li
            key={i}
            className={`flex min-h-0 items-center gap-[2.4vh] rounded-[2.4vh] px-[3vh] py-[1.6vh] transition-opacity duration-[var(--duration-slide)] ${style.fill} ${revealed && !right ? "opacity-35" : ""}`}
            style={{ boxShadow: `0 1vh 0 ${style.edge}` }}
          >
            <TeamShape shape={style.shape} className={`${compact ? "h-[5vh] w-[5vh]" : "h-[7vh] w-[7vh]"} shrink-0`} label={`${style.colour} ${style.shape}`} />
            {image && <CloudImage id={image} width="phone" alt={option} className={`${compact ? "h-[8vh]" : "h-full max-h-[18vh]"} min-h-0 w-auto rounded-[1.4vh] object-contain`} />}
            <span className={`min-w-0 flex-1 font-display leading-tight font-bold break-words ${compact ? "text-[3.2vh]" : "text-[4.4vh]"}`}>{option}</span>
            {right && <span className="shrink-0 font-display text-[5vh] font-bold" aria-label="Right answer">✓</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** How the room answered: a bar per option, in its colour and shape, the right ones ticked. */
export function ResultsChart({ view }: { view: DisplayView }) {
  if (!view.question || !view.counts) return null;
  const counts = view.counts;
  const most = Math.max(1, ...counts);
  return (
    <ol className="flex min-h-0 flex-1 items-end justify-center gap-[4vw]" aria-label="How everyone answered">
      {counts.map((count, i) => {
        const style = optionStyle(i);
        const right = view.correct?.includes(i) ?? false;
        return (
          <li key={i} className={`flex h-full w-[14vw] flex-col items-center justify-end gap-[1vh] ${right ? "" : "opacity-50"}`} aria-label={`${view.question?.options[i] || `Answer ${i + 1}`}: ${count}${right ? ", right" : ""}`}>
            <span className="font-display text-[5vh] leading-none font-bold tabular-nums">
              {right && <span className="mr-[0.6vh]">✓</span>}
              {count}
            </span>
            <span className={`w-full rounded-t-[1.6vh] ${style.fill}`} style={{ height: `${Math.max(4, (count / most) * 100)}%`, boxShadow: `inset 0 -1vh 0 ${style.edge}` }} />
            <span className={`grid h-[7vh] w-full place-items-center rounded-b-[1.6vh] ${style.fill}`}>
              <TeamShape shape={style.shape} className="h-[4.4vh] w-[4.4vh]" />
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function TeamStandingRow({ team }: { team: TeamRow }) {
  const style = teamStyle(team.team);
  return (
    <li className={`flex items-center gap-[2.4vh] rounded-[2vh] px-[2.4vh] py-[1.4vh] ${style.fill}`} style={{ boxShadow: `0 0.8vh 0 ${style.edge}` }}>
      <span className="w-[5vh] text-center font-display text-[4vh] font-bold tabular-nums opacity-80">{team.rank}</span>
      <TeamShape shape={style.shape} className="h-[6vh] w-[6vh]" />
      <span className="min-w-0 flex-1 truncate font-display text-[4vh] font-bold">{teamName(team.team)}</span>
      <span className="text-[2.6vh] font-semibold opacity-80">
        {team.members} player{team.members === 1 ? "" : "s"}
      </span>
      <span className="w-[16vh] text-right font-display text-[5.5vh] leading-none font-bold tabular-nums">{team.score}</span>
    </li>
  );
}

export function StandingRow({ player: p }: { player: PlayerRow }) {
  return (
    <li className="flex items-center gap-[2.4vh] rounded-[2vh] bg-on-scene/[0.08] px-[2.4vh] py-[1.4vh]">
      <span className="w-[5vh] text-center font-display text-[4vh] font-bold tabular-nums opacity-80">{p.rank}</span>
      <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-[7vh] w-[7vh] text-[4.2vh]" />
      <span className="min-w-0 flex-1 truncate font-display text-[4vh] font-bold">{p.name}</span>
      {p.team !== null && <TeamMark team={p.team} className="h-[5vh] w-[5vh]" />}
      {p.streak >= 2 && <span className="rounded-full bg-accent px-[1.6vh] py-[0.4vh] font-display text-[2.4vh] font-bold text-on-accent">{p.streak} in a row</span>}
      {(p.gained ?? 0) > 0 && <span className="font-display text-[3vh] font-bold text-accent">+{p.gained}</span>}
      <span className="w-[16vh] text-right font-display text-[5.5vh] leading-none font-bold tabular-nums">{p.score}</span>
    </li>
  );
}

/** Who scored on this question, best first: the quick ones get a moment on the TV. */
export function Fastest({ players }: { players: PlayerRow[] }) {
  const scorers = [...players].filter((p) => (p.gained ?? 0) > 0).sort((a, b) => (b.gained ?? 0) - (a.gained ?? 0)).slice(0, 3);
  if (scorers.length === 0) return null;
  return (
    <ul className="flex flex-wrap items-center gap-[1.6vh]" aria-label="Quickest right answers">
      <li className="font-display text-[3vh] font-bold text-on-scene/70">Quickest:</li>
      {scorers.map((p) => (
        <li key={p.id} className="flex items-center gap-[1vh] rounded-full bg-on-scene/10 py-[0.5vh] pr-[2vh] pl-[0.5vh] text-[2.8vh] font-semibold">
          <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-[5vh] w-[5vh] text-[3vh]" />
          {p.name}
          <span className="font-display font-bold text-accent">+{p.gained}</span>
        </li>
      ))}
    </ul>
  );
}
