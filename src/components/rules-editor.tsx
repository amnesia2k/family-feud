"use client";

import { useEffect, useState } from "react";
import { notify } from "@/components/toast.tsx";
import { DEFAULT_RULES, ROUND_LIMITS, RULE_PRESETS, RULES, type GameRules, matchingPreset, multiplierList } from "@/games/survey-says/rules.ts";

const TOO_MANY_TOAST = "rules-too-many";

const MULTIPLIER_CHOICES = [1, 2, 3, 4, 5];

/** One-line description of a rule set, for summaries and confirmations. */
export function rulesSummary(r: GameRules): string {
  const rounds = r.multipliers.length;
  return `${rounds} round${rounds === 1 ? "" : "s"} (${multiplierList(r)}) · target ${r.target}${r.canPlayOnAfterTarget ? ", play on allowed" : ""} · Fast Money ${r.fastMoneySeconds.join("/")}s, ${r.fastMoneyTarget} to win`;
}

/**
 * Picks a game's rules: a preset, then optional fine-tuning. Used on the
 * create-game screen and in the lobby. `packQuestions` (main questions in the
 * chosen pack) limits the round count.
 */
export function RulesEditor({
  value,
  onChange,
  packQuestions,
  disabled = false,
}: {
  value: GameRules;
  onChange: (r: GameRules) => void;
  packQuestions?: number;
  disabled?: boolean;
}) {
  const preset = matchingPreset(value);
  const [open, setOpen] = useState(!preset);
  const set = <K extends keyof GameRules>(key: K, v: GameRules[K]) => onChange({ ...value, [key]: v });
  const rounds = value.multipliers.length;
  const maxRounds = Math.min(ROUND_LIMITS.max, packQuestions ?? ROUND_LIMITS.max);
  const tooMany = packQuestions !== undefined && rounds > packQuestions;

  // Warn once when the rules outgrow the pack; clear it when they fit again.
  useEffect(() => {
    if (!tooMany) {
      notify.dismiss(TOO_MANY_TOAST);
      return;
    }
    notify.warning(`These rules need ${rounds} main questions`, {
      id: TOO_MANY_TOAST,
      description: `The pack has ${packQuestions}. Play fewer rounds or add questions to the pack.`,
    });
  }, [tooMany, rounds, packQuestions]);

  const setRounds = (n: number) => {
    const next = Math.max(ROUND_LIMITS.min, Math.min(ROUND_LIMITS.max, n));
    const m = value.multipliers.slice(0, next);
    while (m.length < next) m.push(m.at(-1) ?? 1);
    set("multipliers", m);
  };

  return (
    <fieldset disabled={disabled} className="flex flex-col gap-3">
      <legend className="label">Game rules</legend>
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Rule presets">
        {RULE_PRESETS.map((p) => {
          const on = preset?.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(structuredClone(p.rules))}
              className={`flex flex-col items-start gap-0.5 rounded-[12px] border-2 px-3 py-2.5 text-left transition-colors ${
                on ? "border-brand bg-brand-wash" : "border-line bg-paper hover:border-brand/50"
              }`}
            >
              <span className="flex items-center gap-2 font-display font-bold">
                {p.name}
                {p.rules === DEFAULT_RULES && <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-bold text-muted">Default</span>}
              </span>
              <span className="text-sm text-muted">{p.description}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted">
          {preset ? <strong className="text-ink">{preset.name}</strong> : <strong className="text-ink">Custom rules</strong>}: {rulesSummary(value)}
        </span>
        <button type="button" className="pill" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Hide details" : "Customize"}
        </button>
      </div>

      {open && (
        <div className="flex flex-col gap-4 rounded-[12px] border border-line bg-canvas/60 p-3">
          <Group title="Main game">
            <Row label="Rounds" hint={packQuestions !== undefined ? `This pack has ${packQuestions} main question${packQuestions === 1 ? "" : "s"}.` : undefined}>
              <div className="flex items-center gap-2">
                <button type="button" className="pill !min-h-9 !px-3" aria-label="One round fewer" disabled={rounds <= ROUND_LIMITS.min} onClick={() => setRounds(rounds - 1)}>
                  −
                </button>
                <span className="w-8 text-center font-display text-xl font-bold tabular" aria-live="polite">
                  {rounds}
                </span>
                <button type="button" className="pill !min-h-9 !px-3" aria-label="One round more" disabled={rounds >= maxRounds} onClick={() => setRounds(rounds + 1)}>
                  +
                </button>
              </div>
            </Row>
            <Row label="Points multiplier per round">
              <div className="flex flex-wrap gap-2">
                {value.multipliers.map((m, i) => (
                  <label key={i} className="flex flex-col items-center gap-1 text-xs font-semibold text-muted">
                    R{i + 1}
                    <select
                      className="input !min-h-9 !w-16 !px-2 !py-1 text-center"
                      value={m}
                      onChange={(e) => set("multipliers", value.multipliers.map((x, j) => (j === i ? Number(e.target.value) : x)))}
                    >
                      {MULTIPLIER_CHOICES.map((n) => (
                        <option key={n} value={n}>
                          {n}×
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </Row>
            <Row label="Target score" hint="Checked after each round's points are awarded.">
              <NumberField value={value.target} min={10} max={5000} step={10} onChange={(n) => set("target", n)} />
            </Row>
            <Toggle
              checked={value.canPlayOnAfterTarget}
              onChange={(v) => set("canPlayOnAfterTarget", v)}
              label="Allow playing on after the target"
              hint="You choose: end the main game, or play the next round. After the last round the leader wins."
            />
          </Group>

          <Group title="Face-off and steals">
            <Toggle
              checked={value.faceoffAlternateOnDoubleMiss}
              onChange={(v) => set("faceoffAlternateOnDoubleMiss", v)}
              label="Go down the line when both players miss"
              hint="Off: reopen the buzzers for the next pair instead."
            />
            <Toggle
              checked={value.stealAnswerAddsToPot}
              onChange={(v) => set("stealAnswerAddsToPot", v)}
              label="A successful steal adds its answer's points"
              hint="Off (TV today): the stealing team takes the pot as it stood."
            />
          </Group>

          <Group title="Sudden Death">
            <Row label="Points for the No. 1 answer">
              <select className="input !w-24" value={value.suddenDeathMultiplier} onChange={(e) => set("suddenDeathMultiplier", Number(e.target.value))}>
                {MULTIPLIER_CHOICES.map((n) => (
                  <option key={n} value={n}>
                    {n}×
                  </option>
                ))}
              </select>
            </Row>
          </Group>

          <Group title="Fast Money">
            <Row label="Player 1 clock (seconds)">
              <NumberField value={value.fastMoneySeconds[0]} min={5} max={120} onChange={(n) => set("fastMoneySeconds", [n, value.fastMoneySeconds[1]])} />
            </Row>
            <Row label="Player 2 clock (seconds)">
              <NumberField value={value.fastMoneySeconds[1]} min={5} max={120} onChange={(n) => set("fastMoneySeconds", [value.fastMoneySeconds[0], n])} />
            </Row>
            <Row label="Points to win">
              <NumberField value={value.fastMoneyTarget} min={10} max={1000} step={10} onChange={(n) => set("fastMoneyTarget", n)} />
            </Row>
            <Toggle
              checked={value.fastMoneyFirstPlayerCanWinAlone}
              onChange={(v) => set("fastMoneyFirstPlayerCanWinAlone", v)}
              label="Player 1 can win alone"
              hint="Off (TV): player 2 always plays, even if player 1 already reached the target."
            />
          </Group>

          <Group title="Answer clock">
            <Row label="Starting length" hint="The moderator can still change it during the game.">
              <select className="input !w-24" value={value.answerClockSeconds} onChange={(e) => set("answerClockSeconds", Number(e.target.value))}>
                {[...new Set([...RULES.answerClockChoices, value.answerClockSeconds])]
                  .sort((a, b) => a - b)
                  .map((n) => (
                    <option key={n} value={n}>
                      {n}s
                    </option>
                  ))}
              </select>
            </Row>
          </Group>

          <button type="button" className="pill self-start" onClick={() => onChange(structuredClone(DEFAULT_RULES))}>
            Reset to {RULE_PRESETS[0].name}
          </button>
        </div>
      )}
    </fieldset>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-xs font-bold tracking-wide text-muted uppercase">{title}</h3>
      {children}
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <div className="font-medium">{label}</div>
        {hint && <div className="text-sm text-muted">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-brand" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
    </label>
  );
}

/** Number input that lets the moderator type freely and clamps on blur. */
function NumberField({ value, min, max, step = 1, onChange }: { value: number; min: number; max: number; step?: number; onChange: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (raw: string) => {
    const n = Math.round(Number(raw));
    onChange(Number.isFinite(n) && raw.trim() !== "" ? Math.max(min, Math.min(max, n)) : value);
    setDraft(null);
  };
  return (
    <input
      type="number"
      inputMode="numeric"
      className="input !w-28 text-right tabular"
      min={min}
      max={max}
      step={step}
      value={draft ?? String(value)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={(e) => commit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit((e.target as HTMLInputElement).value);
        }
      }}
    />
  );
}
