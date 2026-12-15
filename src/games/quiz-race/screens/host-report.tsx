"use client";

import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";
import type { HostView, PlayerRow } from "../views.ts";
import { PlayerFace, teamName } from "./quiz-parts.tsx";

/** Right answers as a share of questions played, rounded; "–" before any question closed. */
function accuracy(right: number, of: number): string {
  return of > 0 ? `${Math.round((right / of) * 100)}%` : "–";
}

/** A spreadsheet-safe cell: quoted, with quotes doubled, and a leading = + - @ defused so it can't run as a formula. */
function csvCell(value: string | number): string {
  const text = String(value);
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function reportCsv(view: HostView): string {
  const rows: (string | number)[][] = [["Rank", "Player", ...(view.mode === "teams" ? ["Team"] : []), "Score", "Right", "Played", "Accuracy"]];
  for (const p of view.players) rows.push([p.rank, p.name, ...(view.mode === "teams" ? [p.team ? teamName(p.team) : ""] : []), p.score, p.correctCount, p.played, accuracy(p.correctCount, p.played)]);
  rows.push([]);
  rows.push(["Question", "Prompt", "Answered", "Right", "Players", "Right %"]);
  for (const q of view.report) rows.push([q.number, q.prompt, q.answered, q.correct, q.players, accuracy(q.correct, q.players)]);
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}

function download(view: HostView) {
  const blob = new Blob([reportCsv(view)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${view.packName.replace(/[^\w-]+/g, "-")}-report.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** The end-of-game report: every player's score and accuracy, and how the room did on each question. */
export function HostReport({ view }: { view: HostView }) {
  const hardest = [...view.report].sort((a, b) => a.correct / Math.max(1, a.players) - b.correct / Math.max(1, b.players))[0];
  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-sheet)] border-2 border-line bg-paper p-4 sm:p-6" aria-labelledby="quiz-report">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="quiz-report" className="font-display text-2xl font-bold">
          Report
        </h2>
        <Button variant="secondary" size="sm" onClick={() => download(view)} icon={<SiteIcon name="download" className="h-4 w-4" />}>
          Download CSV
        </Button>
      </div>
      {hardest && hardest.players > 0 && (
        <p className="text-muted">
          Hardest question: <strong className="text-ink">Q{hardest.number}</strong> ({accuracy(hardest.correct, hardest.players)} got it right).
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <caption className="sr-only">Players</caption>
          <thead className="text-muted">
            <tr>
              <th className="py-2 pr-2 font-semibold">#</th>
              <th className="py-2 pr-2 font-semibold">Player</th>
              <th className="py-2 pr-2 text-right font-semibold">Score</th>
              <th className="py-2 pr-2 text-right font-semibold">Right</th>
              <th className="py-2 text-right font-semibold">Accuracy</th>
            </tr>
          </thead>
          <tbody>
            {view.players.map((p) => (
              <PlayerLine key={p.id} player={p} teams={view.mode === "teams"} />
            ))}
          </tbody>
        </table>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <caption className="sr-only">Questions</caption>
          <thead className="text-muted">
            <tr>
              <th className="py-2 pr-2 font-semibold">Q</th>
              <th className="py-2 pr-2 font-semibold">Question</th>
              <th className="py-2 pr-2 text-right font-semibold">Answered</th>
              <th className="py-2 text-right font-semibold">Got it right</th>
            </tr>
          </thead>
          <tbody>
            {view.report.map((q) => (
              <tr key={q.number} className="border-t-2 border-line">
                <td className="py-2 pr-2 font-display font-bold tabular-nums">{q.number}</td>
                <td className="py-2 pr-2">{q.prompt}</td>
                <td className="py-2 pr-2 text-right tabular-nums">
                  {q.answered}/{q.players}
                </td>
                <td className="py-2 text-right font-semibold tabular-nums">{accuracy(q.correct, q.players)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PlayerLine({ player: p, teams }: { player: PlayerRow; teams: boolean }) {
  return (
    <tr className="border-t-2 border-line">
      <td className="py-2 pr-2 font-display font-bold tabular-nums">{p.rank}</td>
      <td className="py-2 pr-2">
        <span className="flex items-center gap-2">
          <PlayerFace name={p.name} avatar={p.avatar} seed={p.id} className="h-7 w-7 text-lg" />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{p.name}</span>
            {teams && p.team !== null && <span className="block text-xs text-muted">{teamName(p.team)}</span>}
          </span>
        </span>
      </td>
      <td className="py-2 pr-2 text-right font-display font-bold tabular-nums">{p.score}</td>
      <td className="py-2 pr-2 text-right tabular-nums">
        {p.correctCount}/{p.played}
      </td>
      <td className="py-2 text-right font-semibold tabular-nums">{accuracy(p.correctCount, p.played)}</td>
    </tr>
  );
}
