"use client";

import { Board, Stage, StrikeMeter, TEAM_FILL, TeamPanel, Tile, ValueBox } from "@/components/board.tsx";
import { secondsLeft } from "@/lib/client.ts";
import { RULES } from "@/shared/rules.ts";
import type { Cue, TeamId } from "@/shared/types.ts";
import type { PublicFmRow, PublicView } from "@/shared/views.ts";

export interface JoinInfo {
  joinUrl: string;
  qrSvg: string;
}

const other = (t: TeamId): TeamId => (t === "A" ? "B" : "A");

/**
 * Everything the projected board shows, from a public snapshot. Pure
 * presentation: the live page and the fixtures page both render this.
 */
export function DisplayStage({
  view,
  now,
  join,
  cue,
  className = "h-full w-full",
}: {
  view: PublicView;
  now: number;
  join: JoinInfo | null;
  cue: Cue | null;
  className?: string;
}) {
  const lobby = view.stage === "lobby";
  return (
    <Stage className={`${lobby ? "!bg-royal" : ""} ${className}`}>
      <div className="flex h-full flex-col px-[3cqw] py-[3cqh]">
        {lobby ? (
          <Lobby view={view} join={join} />
        ) : view.fastMoney ? (
          view.stage === "final" ? (
            <Final view={view} />
          ) : (
            <FastMoney view={view} now={now} />
          )
        ) : view.stage === "fmSetup" ? (
          <FastMoneyIntro view={view} />
        ) : view.stage === "final" ? (
          <Final view={view} />
        ) : (
          <MainBoard view={view} />
        )}
      </div>
      <CueOverlay cue={cue} view={view} />
    </Stage>
  );
}

// ---------- Lobby ----------

function Lobby({ view, join }: { view: PublicView; join: JoinInfo | null }) {
  const host = join ? join.joinUrl.replace(/^https?:\/\//, "").replace(/\/join\/.*$/, "") : "";
  return (
    <div className="grid h-full grid-cols-[auto_1fr] items-center gap-[6cqw]">
      <div className="flex flex-col items-center gap-[2cqh]">
        {/* Black-on-white QR with its own quiet zone. */}
        <div className="aspect-square h-[62cqh] rounded-[2cqh] bg-paper p-[2.4cqh] [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: join?.qrSvg ?? "" }} />
      </div>
      <div className="flex min-w-0 flex-col gap-[4cqh]">
        <div className="flex flex-col gap-[1.6cqh]">
          <h1 className="font-display text-[9cqh] leading-none font-black">Scan to join</h1>
          <p className="text-[3cqh] font-semibold">
            One phone per team. Scan, then name your team. No camera? Go to <span className="font-bold">{host || "this site"}/join</span> and enter:
          </p>
          <div className="self-start rounded-[1.6cqh] bg-gold px-[3cqh] py-[1cqh] font-display text-[11cqh] leading-none font-black tracking-[0.18em] text-ink">
            {view.code}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-[2.4cqh]">
          {(["A", "B"] as const).map((t) => {
            const team = view.teams[t];
            const ready = team.claimed && team.connected;
            const open = team.named === false;
            return (
              <div key={t} className="flex flex-col overflow-hidden rounded-[1.6cqh] bg-paper text-ink">
                <div className={`h-[1.4cqh] ${t === "A" ? "bg-royal" : "bg-gold"}`} />
                <div className="flex flex-col gap-[0.8cqh] px-[2.4cqh] py-[2cqh]">
                  <span className={`line-clamp-3 font-display text-[3.8cqh] leading-tight font-black break-words ${open ? "text-muted" : ""}`}>
                    {open ? `Team ${t === "A" ? 1 : 2}: open` : team.name}
                  </span>
                  <span className={`text-[2.8cqh] font-bold ${ready ? "text-success" : "text-muted"}`}>
                    {ready ? "✓ Connected" : team.claimed ? "↻ Reconnecting" : open ? "○ Waiting for a team to scan" : "○ Waiting for their phone"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        {view.prize && (
          <p className="text-[2.8cqh]">
            Fast Money prize: <span className="font-bold">{view.prize}</span>
          </p>
        )}
      </div>
    </div>
  );
}

// ---------- Main board, face-off, steals, Sudden Death ----------

function MainBoard({ view }: { view: PublicView }) {
  const r = view.round;
  const sd = view.suddenDeath;
  const name = (t: TeamId | null | undefined) => (t ? view.teams[t].name : "");
  const buzzer = r?.buzzer ?? sd?.buzzer ?? null;

  // Per-team outline + tag, and the status line under the board.
  const tag: Record<TeamId, string | null> = { A: null, B: null };
  const outlined: Record<TeamId, boolean> = { A: false, B: false };
  let status = "";
  let statusTone: "plain" | "gold" = "plain";

  const faceoffLive = (view.stage === "faceoff" || (view.stage === "suddenDeath" && !sd?.winner && !sd?.exhausted)) && buzzer;
  if (faceoffLive) {
    if (buzzer.open) status = "Buzzers open!";
    else if (buzzer.downLine && buzzer.answering) {
      tag[buzzer.answering] = "Answering";
      outlined[buzzer.answering] = true;
      status = `Down the line: ${name(buzzer.answering)} answer next`;
    } else if (buzzer.buzzed) {
      tag[buzzer.buzzed] = "Buzzed first";
      outlined[buzzer.buzzed] = buzzer.answering === buzzer.buzzed;
      if (buzzer.answering && buzzer.answering !== buzzer.buzzed) {
        tag[buzzer.answering] = "Answering";
        outlined[buzzer.answering] = true;
        status = `${name(buzzer.answering)} answer next`;
      } else status = `${name(buzzer.buzzed)} buzzed first`;
    } else status = "Face-off. Get ready to buzz";
  } else if (sd?.exhausted && !sd.winner) {
    status = "The moderator will decide the winner";
  } else if (view.stage === "playOrPass" && r?.faceoffWinner) {
    tag[r.faceoffWinner] = "Won face-off";
    outlined[r.faceoffWinner] = true;
    status = `${name(r.faceoffWinner)}: play or pass?`;
  } else if (view.stage === "play" && r?.control) {
    tag[r.control] = "Playing";
    outlined[r.control] = true;
    status = `${name(r.control)} playing the board`;
  } else if (view.stage === "steal" && r?.control) {
    const stealer = other(r.control);
    tag[stealer] = "Stealing";
    outlined[stealer] = true;
    status = `${name(stealer)}: one guess to steal`;
    statusTone = "gold";
  } else if (view.stage === "roundResult" && r?.awardedTo) {
    tag[r.awardedTo] = `+${r.awardedPoints}`;
    status = `${r.steal?.success ? "Stolen! " : r.steal ? "Steal missed. " : ""}${name(r.awardedTo)} win ${r.awardedPoints} points`;
    if (view.winner) status += ` and reach ${view.target}!`;
    statusTone = "gold";
  } else if (sd?.winner) {
    tag[sd.winner] = sd.awardedPoints ? `+${sd.awardedPoints}` : "Winner";
    status = `${name(sd.winner)} win Sudden Death!`;
    statusTone = "gold";
  }

  const label = r
    ? `Round ${r.index + 1}${view.stage === "faceoff" ? " · Face-off" : view.stage === "steal" ? " · Steal" : ""}`
    : "";
  const multLabel = r ? (r.multiplier === 1 ? "Single points" : r.multiplier === 2 ? "Double points ×2" : `Triple points ×${r.multiplier}`) : "";

  return (
    <div className="flex h-full flex-col gap-[2cqh]">
      {sd ? (
        <div className="-mx-[3cqw] -mt-[3cqh] flex items-center justify-center gap-[3cqw] bg-gold py-[1.6cqh] text-ink">
          <span className="font-display text-[5cqh] leading-none font-black">Sudden Death</span>
          <span className="text-[3cqh] font-bold">Find the No. 1 answer</span>
        </div>
      ) : (
        <header className="flex items-center justify-between">
          <span className="font-display text-[3cqh] font-black tracking-wide uppercase">{label}</span>
          {r && (
            <span className={`rounded-[1cqh] px-[1.4cqh] py-[0.5cqh] text-[2.4cqh] font-bold ${r.multiplier > 1 ? "bg-gold text-ink" : "bg-white/12 text-white"}`}>
              {multLabel}
            </span>
          )}
        </header>
      )}

      <h1 className="line-clamp-2 text-center font-display text-[4.6cqh] leading-tight font-black break-words">{r?.prompt ?? sd?.prompt}</h1>

      <div className="grid min-h-0 flex-1 grid-cols-[18cqw_1fr_18cqw] items-start gap-[2.4cqw]">
        <TeamPanel team="A" name={view.teams.A.name} score={view.teams.A.score} outlined={outlined.A} tag={tag.A} />
        <div className="flex h-full min-h-0 flex-col gap-[2cqh]">
          <div className="flex justify-center">
            {r && <ValueBox label="Round pot" value={r.pot} sub={r.multiplier > 1 ? `answer values ×${r.multiplier}` : "answer values ×1"} />}
            {sd && <ValueBox label="Sudden Death" value={sd.top ? sd.top.points : "?"} sub="No. 1 answer only" />}
          </div>
          <div className="min-h-0 flex-1">
            {r && <Board tiles={r.tiles} />}
            {sd && (
              <div className="flex h-full items-center">
                <div className="mx-auto h-[18cqh] w-[70%]">
                  <Tile tile={sd.top ? { rank: 1, revealed: true, ...sd.top } : { rank: 1, revealed: false }} />
                </div>
              </div>
            )}
          </div>
          <p
            className={`min-h-[6cqh] rounded-[1.2cqh] px-[2cqh] py-[1cqh] text-center font-display text-[3.4cqh] leading-tight font-black ${
              statusTone === "gold" ? "bg-gold text-ink" : "text-white"
            }`}
            aria-live="polite"
          >
            {status}
          </p>
        </div>
        <TeamPanel team="B" name={view.teams.B.name} score={view.teams.B.score} outlined={outlined.B} tag={tag.B} />
      </div>

      {r && (
        <footer className="flex justify-center">
          <StrikeMeter count={r.strikes} />
        </footer>
      )}
    </div>
  );
}

// ---------- Fast Money ----------

function FastMoneyIntro({ view }: { view: PublicView }) {
  const w = view.winner!;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-[4cqh] text-center">
      <span className={`rounded-[1.6cqh] px-[3cqh] py-[1.2cqh] font-display text-[5cqh] font-black ${TEAM_FILL[w]}`}>{view.teams[w].name}</span>
      <h1 className="font-display text-[13cqh] leading-none font-black text-gold">Fast Money</h1>
      <p className="max-w-[70cqw] text-[3.4cqh] font-semibold">
        Two players. Five questions. {RULES.fastMoneyTarget} points or more wins{view.prize ? `: ${view.prize}` : "."}
      </p>
    </div>
  );
}

function FastMoney({ view, now }: { view: PublicView; now: number }) {
  const fm = view.fastMoney!;
  const timed = view.stage === "fmTurn";
  const player = fm.players[fm.turn];

  if (timed) {
    const running = fm.status === "running";
    const left = running ? secondsLeft(fm.deadline, now) : fm.status === "ready" ? fm.seconds : 0;
    const urgent = running && left <= 5;
    return (
      <div className="flex h-full flex-col">
        <FmHeader view={view} />
        <div className="flex flex-1 flex-col items-center justify-center gap-[3cqh] text-center">
        <p className="font-display text-[4.4cqh] font-black">
          {player} <span className="font-semibold opacity-85">· Player {fm.turn + 1}</span>
        </p>
        <div
          className={`flex h-[44cqh] min-w-[44cqh] items-center justify-center rounded-[3cqh] px-[4cqh] ${urgent ? "bg-strike text-white" : "bg-paper text-ink"}`}
          role="timer"
          aria-label={`${left} seconds left`}
        >
          <span className="font-display text-[34cqh] leading-none font-black tabular">{left}</span>
        </div>
        <p className="text-[3cqh] font-semibold">
          {fm.status === "ready" ? `${fm.seconds} seconds. The clock starts after the first question.` : fm.status === "running" ? "seconds left" : "Time!"}
        </p>
        </div>
      </div>
    );
  }

  // Scoring and reveal: five aligned rows and a prominent combined total.
  const rows = fm.rows[fm.turn];
  const p1Total = fm.totals[0];
  return (
    <div className="flex h-full flex-col gap-[2.4cqh]">
      <FmHeader view={view} />
      <div className="grid min-h-0 flex-1 grid-cols-[1fr_34cqh] gap-[4cqw]">
        <div className="flex min-h-0 flex-col gap-[1.4cqh]">
          <p className="font-display text-[3.6cqh] font-black">
            {player}&apos;s answers {view.stage === "fmJudge" && <span className="font-semibold opacity-85">· scoring…</span>}
          </p>
          <div className="grid min-h-0 flex-1 grid-rows-5 gap-[1.4cqh]">
            {rows.map((row, i) => (
              <FmRow key={i} row={row} />
            ))}
          </div>
        </div>
        <div className="flex flex-col justify-center gap-[2.4cqh]">
          {fm.turn === 1 && p1Total !== null && (
            <div className="rounded-[1.4cqh] bg-white/10 px-[2cqh] py-[1.4cqh] text-center">
              <div className="text-[2cqh] font-bold uppercase">{fm.players[0]}</div>
              <div className="font-display text-[5cqh] leading-none font-black tabular">{p1Total}</div>
            </div>
          )}
          <div className={`flex flex-col items-center rounded-[2cqh] px-[2cqh] py-[2cqh] ${fm.won ? "bg-gold text-ink" : "bg-paper text-ink"}`}>
            <span className="text-[2.2cqh] font-bold uppercase">Combined</span>
            <span className="font-display text-[12cqh] leading-none font-black tabular">{fm.combined ?? "—"}</span>
            <span className="text-[2.4cqh] font-bold">of {fm.fmTarget}</span>
          </div>
          {fm.won && <p className="text-center font-display text-[4cqh] leading-tight font-black text-gold">{fm.fmTarget} reached!</p>}
        </div>
      </div>
    </div>
  );
}

function FmHeader({ view }: { view: PublicView }) {
  const fm = view.fastMoney!;
  return (
    <header className="flex w-full items-center justify-between">
      <span className="font-display text-[4cqh] font-black text-gold">Fast Money</span>
      <span className={`rounded-[1cqh] px-[1.4cqh] py-[0.5cqh] text-[2.4cqh] font-bold ${TEAM_FILL[fm.team]}`}>{view.teams[fm.team].name}</span>
    </header>
  );
}

function FmRow({ row }: { row: PublicFmRow }) {
  if (row.revealStep === 0) {
    return <div className="min-h-0 rounded-[1.2cqh] bg-royal shadow-[0_0.45cqh_0_var(--color-royal-edge)]" />;
  }
  return (
    <div className="flex min-h-0 overflow-hidden rounded-[1.2cqh] bg-paper text-ink">
      <span className="flex min-w-0 flex-1 items-center px-[2cqh]">
        <span className="line-clamp-2 font-display text-[3.6cqh] leading-tight font-black break-words">{row.text}</span>
      </span>
      <span className="flex w-[12cqh] shrink-0 items-center justify-center bg-gold font-display text-[4.6cqh] font-black tabular">
        {row.revealStep === 2 ? row.points : ""}
      </span>
    </div>
  );
}

// ---------- Final ----------

function Final({ view }: { view: PublicView }) {
  const fm = view.fastMoney;
  const w = view.winner;
  const fmUnfinished = view.endedEarly && fm && fm.won === null;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-[4cqh] text-center">
      {view.endedEarly && !w && <span className="font-display text-[7cqh] leading-tight font-black">Game over</span>}
      {w && (
        <>
          <span className="text-[3cqh] font-bold uppercase">Winners</span>
          <span className={`max-w-[80cqw] rounded-[2cqh] px-[4cqh] py-[1.6cqh] font-display text-[9cqh] leading-tight font-black break-words ${TEAM_FILL[w]}`}>
            {view.teams[w].name}
          </span>
        </>
      )}
      {fm && (
        <div className="flex flex-col items-center gap-[1.4cqh]">
          <p className="font-display text-[5cqh] font-black">
            Fast Money: <span className="text-gold tabular">{fm.combined ?? 0}</span> of {fm.fmTarget}
          </p>
          <div className="h-[1.2cqh] w-[60cqw] overflow-hidden rounded-full bg-white/15">
            {fm.won && <div className="accent-sweep h-full w-full bg-gold" />}
          </div>
          <p className="font-display text-[4cqh] font-black">
            {fm.won ? `Bonus won${view.prize ? `: ${view.prize}` : "!"}` : fmUnfinished ? "Fast Money ended early." : "So close. Great game!"}
          </p>
        </div>
      )}
      <div className="grid w-[60cqw] grid-cols-2 gap-[3cqw]">
        {(["A", "B"] as const).map((t) => (
          <div key={t} className={`rounded-[1.6cqh] px-[2cqh] py-[1.6cqh] ${TEAM_FILL[t]}`}>
            <div className="line-clamp-1 font-display text-[3cqh] font-black">{view.teams[t].name}</div>
            <div className="font-display text-[7cqh] leading-none font-black tabular">{view.teams[t].score}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Cues ----------

function CueOverlay({ cue, view }: { cue: Cue | null; view: PublicView }) {
  if (!cue) return null;
  let content: React.ReactNode = null;
  if (cue.kind === "strike") {
    const n = cue.count && cue.count > 0 ? Math.min(cue.count, 3) : 1;
    content = (
      <div className="flex gap-[3cqw]">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className="flex h-[40cqh] w-[40cqh] items-center justify-center rounded-[4cqh] bg-strike font-display text-[34cqh] leading-none font-black text-white">
            ✕
          </span>
        ))}
      </div>
    );
  } else if (cue.kind === "buzz" && cue.team) {
    content = (
      <span className={`rounded-[2.4cqh] px-[5cqh] py-[2.4cqh] font-display text-[8cqh] font-black ${TEAM_FILL[cue.team]}`}>
        {view.teams[cue.team].name} buzzed first
      </span>
    );
  } else if (cue.kind === "duplicate") {
    content = <span className="rounded-[2.4cqh] bg-strike px-[5cqh] py-[2.4cqh] font-display text-[8cqh] font-black text-white">Duplicate. Try again</span>;
  } else if (cue.kind === "timeout") {
    content = <span className="rounded-[2.4cqh] bg-strike px-[5cqh] py-[2.4cqh] font-display text-[10cqh] font-black text-white">Time!</span>;
  }
  if (!content) return null;
  return (
    <div key={cue.id} className="cue-pop pointer-events-none absolute inset-0 z-10 flex items-center justify-center" aria-hidden>
      {content}
    </div>
  );
}
