"use client";

import type { Mode } from "@/games/quiz-race/types.ts";

export interface RaceToggles {
  shuffle: boolean;
  friendlyNames: boolean;
  twoStep: boolean;
}

const MODES: { value: Mode; title: string; hint: string }[] = [
  { value: "classic", title: "Classic", hint: "Every phone plays for itself." },
  { value: "teams", title: "Teams", hint: "Phones are split into teams; a team scores its players' average." },
];

const TOGGLES: { key: keyof RaceToggles; title: string; hint: string }[] = [
  { key: "shuffle", title: "Shuffle the questions", hint: "Play the pack in a random order." },
  { key: "friendlyNames", title: "Friendly names", hint: "Give every phone a fun party name, so nobody joins as something rude." },
  { key: "twoStep", title: "2-Step Join", hint: "Guests also tap a pattern shown on the TV, so only people in the room can join." },
];

interface QuizRaceOptionsProps {
  mode: Mode;
  onMode: (m: Mode) => void;
  teams: number;
  onTeams: (n: number) => void;
  teamRange: [number, number];
  toggles: RaceToggles;
  onToggles: (t: RaceToggles) => void;
}

/** Quiz Race's setup choices: classic or teams (and how many), then the extras. */
export function QuizRaceOptions({ mode, onMode, teams, onTeams, teamRange: [min, max], toggles, onToggles }: QuizRaceOptionsProps) {
  const teamCounts = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Mode">
        {MODES.map((m) => {
          const on = m.value === mode;
          return (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onMode(m.value)}
              className={`flex flex-col items-start gap-1 rounded-[var(--radius-control)] border-2 p-4 text-left transition-colors ${on ? "border-brand bg-brand-wash" : "border-line bg-paper hover:border-brand/50"}`}
            >
              <span className="font-display text-lg font-bold">{m.title}</span>
              <span className="text-sm text-muted">{m.hint}</span>
            </button>
          );
        })}
      </div>

      {mode === "teams" && (
        <div className="flex flex-col gap-2">
          <p className="label" id="team-count">
            How many teams?
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="team-count">
            {teamCounts.map((n) => {
              const on = n === teams;
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => onTeams(n)}
                  className={`grid h-12 w-12 place-items-center rounded-full border-2 font-display text-lg font-bold tabular-nums transition-colors ${on ? "border-brand bg-brand text-on-brand" : "border-line bg-paper hover:border-brand/50"}`}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-muted">Phones are shared out evenly as they join.</p>
        </div>
      )}

      <ul className="flex flex-col gap-2">
        {TOGGLES.map((t) => (
          <li key={t.key}>
            <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border-2 border-line p-3 hover:border-brand/50">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-brand" checked={toggles[t.key]} onChange={(e) => onToggles({ ...toggles, [t.key]: e.target.checked })} />
              <span>
                <span className="block font-display font-bold">{t.title}</span>
                <span className="block text-sm text-muted">{t.hint}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
