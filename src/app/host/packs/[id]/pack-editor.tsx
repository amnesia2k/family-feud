"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useConvex, useMutation } from "convex/react";
import { use, useEffect, useMemo, useState } from "react";
import { AppShell, PageTitle } from "@/components/app-shell";
import { Board, Stage } from "@/components/board.tsx";
import { SiteIcon } from "@/components/site-icon";
import { notify } from "@/components/toast.tsx";
import { errorMessage } from "@/features/game/to-ack.ts";
import {
  SECTION_LABEL,
  SECTION_REQUIREMENTS,
  blankQuestion,
  isBlankAnswer,
  isPlayable,
  newId,
  rankAnswers,
  validatePack,
  type PackIssue,
  type Section,
} from "@/shared/pack.ts";
import { DEFAULT_RULES, ROUND_LIMITS, RULE_PRESETS, RULES } from "@/shared/rules.ts";
import type { Answer, Pack, Question } from "@/shared/types.ts";
import { api } from "../../../../../convex/_generated/api";

type SaveState = { kind: "idle" } | { kind: "dirty" } | { kind: "saving" } | { kind: "saved"; playable: boolean } | { kind: "error"; message: string };

export default function PackEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [pack, setPack] = useState<Pack | null>(null);
  const [builtIn, setBuiltIn] = useState(false);
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [loadError, setLoadError] = useState<string | null>(null);
  const [section, setSection] = useState<Section>("main");
  const convex = useConvex();
  const savePack = useMutation(api.packs.save);
  const createPack = useMutation(api.packs.create);

  // Loaded once, not subscribed: the editor holds a local draft, and a live
  // update must never overwrite edits the host hasn't saved yet.
  useEffect(() => {
    convex.query(api.packs.get, { id }).then(
      (r) => {
        setPack(r.pack);
        setBuiltIn(r.builtIn);
      },
      (e: unknown) => setLoadError(errorMessage(e, "Couldn't load this pack.")),
    );
  }, [convex, id]);

  const dirty = save.kind === "dirty" || save.kind === "error";
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const issues = useMemo(() => (pack ? validatePack(pack) : []), [pack]);
  const errors = issues.filter((i) => i.level === "error");

  if (loadError && !pack) {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-4 p-6">
        <p className="font-semibold text-strike">✕ {loadError}</p>
        <Link href="/host/packs" className="btn-secondary">
          Back to packs
        </Link>
      </main>
    );
  }
  if (!pack) return <LoadingScreen label="Opening the pack" />;

  const update = (fn: (p: Pack) => Pack) => {
    if (builtIn) return;
    setPack((p) => (p ? fn(p) : p));
    setSave({ kind: "dirty" });
  };

  async function doSave() {
    if (!pack) return;
    setSave({ kind: "saving" });
    try {
      const r = await notify.promise(savePack({ id: pack.id, pack }), {
        loading: "Saving…",
        success: (res) => (isPlayable(res.pack) ? `${res.pack.name} saved` : `Draft saved. Fix the issues before playing.`),
        error: (e) => errorMessage(e, "Couldn't save. Check the connection and try again."),
      });
      setPack(r.pack);
      setSave({ kind: "saved", playable: isPlayable(r.pack) });
    } catch (e) {
      setSave({ kind: "error", message: errorMessage(e, "Couldn't save. Check the connection and try again.") });
    }
  }

  async function duplicate() {
    if (!pack) return;
    try {
      const r = await notify.promise(createPack({ from: { kind: "copy", id: pack.id } }), {
        loading: "Duplicating…",
        success: (res) => `${res.pack.name} created`,
        error: (e) => errorMessage(e, "Couldn't duplicate the pack. Try again."),
      });
      router.push(`/host/packs/${r.pack.id}`);
    } catch {
      // The toast already explains it.
    }
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${pack!.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "pack"}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const setQuestion = (sec: Section, index: number, q: Question) => update((p) => ({ ...p, [sec]: p[sec].map((x, i) => (i === index ? q : x)) }));
  const req = SECTION_REQUIREMENTS[section];

  return (
    <AppShell>
      <PageTitle
        title={builtIn ? "View pack" : "Pack builder"}
        subtitle={builtIn ? "Built-in packs are read-only." : "Write your boards step by step. Answers rank by survey count."}
        actions={
          <>
            <Link href="/host/packs" className="pill">
              <SiteIcon name="back" /> All packs
            </Link>
            <button className="pill" onClick={exportJson}>
              <SiteIcon name="download" /> Export JSON
            </button>
            {builtIn && (
              <button className="pill pill-brand" onClick={duplicate}>
                <SiteIcon name="copy" /> Duplicate to edit
              </button>
            )}
          </>
        }
      />

      <div className="flex flex-1 flex-col gap-5">
        {builtIn && (
          <p className="alert-info">
            <SiteIcon name="info" /> Built-in packs are read-only. Duplicate this one to make your own version.
          </p>
        )}

        <section className="panel panel-warm flex flex-col gap-4">
          <h2>Pack details</h2>
          <div>
            <label className="label" htmlFor="pname">
              Pack name
            </label>
            <input id="pname" className="input text-lg font-semibold" value={pack.name} disabled={builtIn} onChange={(e) => update((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div>
            <label className="label" htmlFor="pdesc">
              Description
            </label>
            <input id="pdesc" className="input" value={pack.description} disabled={builtIn} onChange={(e) => update((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <label className="flex min-h-12 items-start gap-3">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-brand" checked={pack.practice} disabled={builtIn} onChange={(e) => update((p) => ({ ...p, practice: e.target.checked }))} />
            <span className="text-sm">
              <strong>Practice counts.</strong> The numbers were made up for rehearsal, not collected from a survey. The moderator sees this label so nobody mistakes them for real results.
            </span>
          </label>
        </section>

        <nav className="sticky top-16 z-10 grid grid-cols-3 gap-1 rounded-[12px] border border-line bg-canvas p-1" aria-label="Pack sections">
          {(["main", "suddenDeath", "fastMoney"] as const).map((sec) => {
            const n = issues.filter((i) => i.section === sec && i.level === "error").length;
            const active = section === sec;
            return (
              <button
                key={sec}
                onClick={() => setSection(sec)}
                aria-current={active}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-[9px] px-2 font-display text-sm font-semibold transition-colors ${active ? "bg-brand text-on-brand" : "text-ink hover:bg-paper"}`}
              >
                {SECTION_LABEL[sec]}
                {n > 0 && <span className={`rounded-full px-1.5 text-xs ${active ? "bg-paper text-strike" : "bg-strike text-white"}`}>{n}</span>}
              </button>
            );
          })}
        </nav>

        <SectionHelp section={section} />

        {pack[section].map((q, i) => (
          <QuestionEditor
            key={q.id}
            section={section}
            index={i}
            q={q}
            readOnly={builtIn}
            issues={issues.filter((x) => x.section === section && x.index === i)}
            onChange={(nq) => setQuestion(section, i, nq)}
            onRemove={req.optional || pack[section].length > req.min ? () => update((p) => ({ ...p, [section]: p[section].filter((_, j) => j !== i) })) : undefined}
          />
        ))}
        {!builtIn && pack[section].length < req.max && (
          <button className="btn-primary w-full" onClick={() => update((p) => ({ ...p, [section]: [...p[section], blankQuestion()] }))}>
            <SiteIcon name="plus" className="h-5 w-5" /> Add {SECTION_LABEL[section]} question
          </button>
        )}

        {issues.filter((i) => i.index === undefined).length > 0 && (
          <ul className="panel flex flex-col gap-1 text-sm">
            {issues
              .filter((i) => i.index === undefined)
              .map((i, n) => (
                <li key={n} className={i.level === "error" ? "font-semibold text-strike" : "text-muted"}>
                  {i.level === "error" ? "✕ " : "! "}
                  {i.message}
                </li>
              ))}
          </ul>
        )}
      </div>

      {!builtIn && (
        <div className="safe-bottom sticky bottom-3 z-20 rounded-[14px] border border-line bg-paper px-4 pt-3 shadow-[0_8px_24px_#0f172a14]">
          <div className="flex items-center gap-3">
            <p className="min-w-0 flex-1 text-sm font-semibold" role="status" aria-live="polite">
              {save.kind === "saving" ? (
                <span className="text-muted">Saving…</span>
              ) : save.kind === "error" ? (
                <span className="text-strike">✕ Not saved: {save.message}</span>
              ) : save.kind === "saved" ? (
                save.playable ? (
                  <span className="text-success">✓ Saved. Ready to play.</span>
                ) : (
                  <span className="text-muted">✓ Draft saved. Fix {errors.length} issue{errors.length === 1 ? "" : "s"} before playing.</span>
                )
              ) : save.kind === "dirty" ? (
                <span className="text-ink">● Unsaved changes{errors.length ? ` · ${errors.length} issue${errors.length === 1 ? "" : "s"}` : ""}</span>
              ) : errors.length ? (
                <span className="text-muted">
                  {errors.length} issue{errors.length === 1 ? "" : "s"} before this pack is playable
                </span>
              ) : (
                <span className="text-success">✓ Playable</span>
              )}
            </p>
            <button className="btn-primary shrink-0" disabled={save.kind === "saving" || !dirty} onClick={doSave}>
              <SiteIcon name="check" className="h-5 w-5" /> Save draft
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function SectionHelp({ section }: { section: Section }) {
  const text: Record<Section, React.ReactNode> = {
    main: (
      <>
        One board per round, up to {ROUND_LIMITS.max}. Every question has {RULES.minAnswers} to {RULES.maxAnswers} answers; leave spare rows empty if a question has fewer. The moderator sets the rounds,
        multipliers and target for each game: {RULE_PRESETS.map((p) => `${p.name} plays ${p.rules.multipliers.length}`).join(", ")}. Extra boards go unused, so
        writing {Math.max(...RULE_PRESETS.map((p) => p.rules.multipliers.length))} or more fits every preset.
      </>
    ),
    suddenDeath: (
      <>
        <strong>Optional.</strong> Tie-breaker questions used when nobody reaches the target after the main rounds. Only the No. 1 answer counts, so each needs a clear top
        answer. Leave this empty if you like: Sudden Death still happens when it&apos;s needed, and the moderator writes a question on the spot. The
        same happens if every prepared question is missed.
      </>
    ),
    fastMoney: (
      <>
        <strong>Optional.</strong> Exactly {RULES.fastMoneyQuestions} questions, asked to both players in order. Raw counts with no multiplier. The team needs the
        Fast Money target combined (<strong>{DEFAULT_RULES.fastMoneyTarget}</strong> by default). Leave this empty to end the game when a team wins. Blank questions are ignored.
      </>
    ),
  };
  return <p className="text-sm text-muted">{text[section]}</p>;
}

function QuestionEditor({
  section,
  index,
  q,
  readOnly,
  issues,
  onChange,
  onRemove,
}: {
  section: Section;
  index: number;
  q: Question;
  readOnly: boolean;
  issues: PackIssue[];
  onChange: (q: Question) => void;
  onRemove?: () => void;
}) {
  const [preview, setPreview] = useState(false);
  const ranked = rankAnswers(q);
  const rankOf = new Map(ranked.map((a, i) => [a.id, i]));
  const total = q.answers.reduce((n, a) => n + (a.points || 0), 0);
  const mult = section === "main" ? (DEFAULT_RULES.multipliers[index] ?? DEFAULT_RULES.multipliers.at(-1)!) : section === "suddenDeath" ? DEFAULT_RULES.suddenDeathMultiplier : 1;
  const topTied = ranked.length > 1 && ranked[0].points === ranked[1].points;
  const over = total > RULES.surveySize;

  const setAnswer = (id: string, patch: Partial<Answer>) => onChange({ ...q, answers: q.answers.map((a) => (a.id === id ? { ...a, ...patch } : a)) });

  /** Swap rank with the tied neighbour above (-1) or below (+1). */
  const moveTie = (id: string, dir: -1 | 1) => {
    const r = rankOf.get(id)!;
    const neighbour = ranked[r + dir];
    if (!neighbour || neighbour.points !== ranked[r].points) return;
    const i = q.answers.findIndex((a) => a.id === id);
    const j = q.answers.findIndex((a) => a.id === neighbour.id);
    const next = [...q.answers];
    [next[i], next[j]] = [next[j], next[i]];
    onChange({ ...q, answers: next, designatedTopId: q.designatedTopId });
  };

  const title = section === "main" ? `Round ${index + 1} · ${mult}×` : section === "suddenDeath" ? `Reserve ${index + 1}` : `Question ${index + 1}`;
  const questionErrors = issues.filter((i) => i.level === "error");

  return (
    <section className={`panel panel-warm flex flex-col gap-4 ${questionErrors.length ? "!border-strike" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-xl font-bold">{title}</h3>
        {onRemove && !readOnly && (
          <button className="pill pill-danger" onClick={onRemove}>
            <SiteIcon name="trash" /> Remove question
          </button>
        )}
      </div>

      <div>
        <label className="label" htmlFor={`prompt-${q.id}`}>
          Question
        </label>
        <textarea
          id={`prompt-${q.id}`}
          className="input min-h-20 text-lg"
          placeholder="Name something…"
          value={q.prompt}
          disabled={readOnly}
          onChange={(e) => onChange({ ...q, prompt: e.target.value })}
        />
      </div>

      <div className="flex flex-col gap-3">
        {q.answers.map((a, i) => {
          const r = rankOf.get(a.id)!;
          const tiedUp = r > 0 && ranked[r - 1].points === a.points;
          const tiedDown = r < ranked.length - 1 && ranked[r + 1].points === a.points;
          const tied = tiedUp || tiedDown;
          return (
            <div key={a.id} className="flex flex-col gap-2 rounded-[12px] border border-line bg-paper p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center text-sm font-bold">
                  <span className="rank-chip">#{r + 1}</span>
                  {tied && <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-xs text-on-accent">Tied count</span>}
                </span>
                {!readOnly && (
                  <button
                    className="grid h-9 w-9 place-items-center rounded-lg text-strike hover:bg-[#fef2f2]"
                    onClick={() => onChange({ ...q, answers: q.answers.filter((x) => x.id !== a.id) })}
                    aria-label={`Remove answer ${a.label || r + 1}`}
                  >
                    <SiteIcon name="trash" className="h-5 w-5" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-[1fr_6.5rem] gap-2">
                <div>
                  <label className="label" htmlFor={`label-${a.id}`}>
                    Answer
                  </label>
                  <input id={`label-${a.id}`} className="input" value={a.label} disabled={readOnly} onChange={(e) => setAnswer(a.id, { label: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor={`count-${a.id}`}>
                    Survey count
                  </label>
                  <input
                    id={`count-${a.id}`}
                    className="input text-center font-display text-lg font-black tabular"
                    inputMode="numeric"
                    value={String(a.points)}
                    disabled={readOnly}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, "");
                      setAnswer(a.id, { points: v === "" ? 0 : Math.min(RULES.surveySize, Number.parseInt(v, 10)) });
                    }}
                    aria-describedby={i === 0 ? `guide-${q.id}` : undefined}
                  />
                </div>
              </div>
              {i === 0 && (
                <p id={`guide-${q.id}`} className="rounded-lg bg-surface-tint p-2 text-sm">
                  Survey 100 people. Each person who gave an answer adds one point to it. If 38 people said “Rice,” enter 38. Higher counts rank first.
                </p>
              )}
              {mult > 1 && a.points > 0 && (
                <p className="text-sm text-muted">
                  {a.points} base points × {mult} = <strong className="text-ink">{a.points * mult}</strong> {section === "suddenDeath" ? "in Sudden Death" : "if awarded in this round"}
                </p>
              )}
              <div>
                <label className="label" htmlFor={`alias-${a.id}`}>
                  Also accept (optional, comma separated)
                </label>
                <AliasInput id={`alias-${a.id}`} value={a.aliases} disabled={readOnly} onChange={(aliases) => setAnswer(a.id, { aliases })} />
              </div>
              {tied && !readOnly && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-canvas p-2">
                  <span className="text-sm font-semibold">Tie order</span>
                  <button className="btn-secondary !min-h-10 text-sm" disabled={!tiedUp} onClick={() => moveTie(a.id, -1)}>
                    ↑ Rank higher
                  </button>
                  <button className="btn-secondary !min-h-10 text-sm" disabled={!tiedDown} onClick={() => moveTie(a.id, 1)}>
                    ↓ Rank lower
                  </button>
                  {section === "suddenDeath" && topTied && r <= 1 && a.points === ranked[0].points && (
                    <label className="flex min-h-10 items-center gap-2 text-sm font-semibold">
                      <input type="radio" className="h-5 w-5 accent-brand" name={`top-${q.id}`} checked={q.designatedTopId === a.id} onChange={() => onChange({ ...q, designatedTopId: a.id })} />
                      Designate as No. 1
                    </label>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!readOnly && (
        <button
          className="btn-secondary"
          disabled={q.answers.length >= RULES.maxAnswers}
          onClick={() => onChange({ ...q, answers: [...q.answers, { id: newId("a"), label: "", points: 0, aliases: [] }] })}
        >
          + Add answer ({q.answers.length} of {RULES.maxAnswers})
        </button>
      )}

      <div>
        <div className="h-3 overflow-hidden rounded-full border border-line bg-canvas">
          <div className={`h-full ${over ? "bg-strike" : "bg-brand"}`} style={{ width: `${Math.min(100, total)}%` }} />
        </div>
        <p className={`mt-1 text-sm font-semibold ${over ? "text-strike" : ""}`}>
          {over ? "✕ " : ""}
          {total} of {RULES.surveySize} responses on the board
        </p>
        {!over && total < RULES.surveySize && total > 0 && <p className="text-sm text-muted">That&apos;s fine: less common answers can be left off the board.</p>}
      </div>

      {issues.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {issues.map((i, n) => (
            <li key={n} className={i.level === "error" ? "font-semibold text-strike" : "text-muted"}>
              {i.level === "error" ? "✕ " : "! "}
              {i.message.replace(/^[^:]+: /, "")}
            </li>
          ))}
        </ul>
      )}

      <button className="btn-secondary" onClick={() => setPreview((p) => !p)} aria-expanded={preview}>
        {preview ? "Hide board preview" : "Preview board"}
      </button>
      {preview && (
        <div>
          <Stage className="aspect-video w-full rounded-xl">
            <div className="flex h-full flex-col gap-[3cqh] p-[4cqh]">
              <p className="line-clamp-2 text-center font-display text-[6cqh] leading-tight font-black">{q.prompt || "Your question"}</p>
              <div className="min-h-0 flex-1">
                <Board tiles={ranked.filter((a) => !isBlankAnswer(a)).map((a, i) => ({ rank: i + 1, revealed: true, label: a.label || "(blank)", points: a.points }))} />
              </div>
            </div>
          </Stage>
          <p className="mt-1 text-sm text-muted">Tiles show base counts. {mult > 1 ? `The round pot applies ×${mult}.` : ""}</p>
        </div>
      )}
    </section>
  );
}

function AliasInput({ id, value, onChange, disabled }: { id: string; value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) {
  const [text, setText] = useState(value.join(", "));
  return (
    <input
      id={id}
      className="input"
      value={text}
      disabled={disabled}
      onChange={(e) => {
        setText(e.target.value);
        onChange(
          e.target.value
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        );
      }}
    />
  );
}
