// Presentation fixtures: real game states produced by the rules engine, so
// every screen can be reviewed without running a live game.

import { applyCommand, createGame } from "@/games/survey-says/engine.ts";
import type { Actor, Command } from "@/games/survey-says/protocol.ts";
import { STARTER_PACK } from "@/games/survey-says/starter-pack.ts";
import type { GameState, Pack, TeamId } from "@/games/survey-says/types.ts";
import { publicView, teamView, type PublicView, type TeamView } from "@/games/survey-says/views.ts";

const HOST: Actor = { role: "host" };
const SYS: Actor = { role: "system" };
const ALL = { A: true, B: true, display: true };

function apply(s: GameState, actor: Actor, cmd: Command, now = 0): GameState {
  const r = applyCommand(s, actor, cmd, now);
  if (!r.ok) throw new Error(`${cmd.type}: ${r.error}`);
  return r.state;
}
const host = (s: GameState, ...cmds: Command[]) => cmds.reduce((acc, c) => apply(acc, HOST, c), s);

function game(pack: Pack = STARTER_PACK, names: [string, string] = ["Lions", "Tigers"], claim = true) {
  let s = createGame({ roomId: "fixture", code: "K7QPM", pack, teamNames: names, prize: "Pizza night", now: 0 });
  if (claim) {
    s = apply(s, SYS, { type: "claimTeam", team: "A", avatar: "lion" });
    s = apply(s, SYS, { type: "claimTeam", team: "B", avatar: "tiger" });
  }
  return s;
}
const ans = (s: GameState, rank: number) => s.pack.main[s.round!.index].answers[rank - 1].id;
const buzz = (s: GameState, t: TeamId) => apply(s, { role: "team", team: t }, { type: "buzz", windowId: (s.stage === "suddenDeath" ? s.suddenDeath! : s.round!).faceoff.windowId });

function winFaceoff(s: GameState, t: TeamId) {
  s = host(s, { type: "openBuzzers" });
  s = buzz(s, t);
  s = host(s, { type: "faceoffJudge", answerId: ans(s, 1) });
  return host(s, { type: "playOrPass", choice: "play" });
}
/** Round where the playing team strikes out and the steal fails. */
function strikeOutRound(s: GameState, t: TeamId) {
  s = winFaceoff(s, t);
  s = host(s, { type: "strike" }, { type: "strike" }, { type: "strike" }, { type: "stealJudge", answerId: null });
  return host(s, { type: "next" });
}

function longPack(): Pack {
  const p = structuredClone(STARTER_PACK);
  p.main[0] = {
    id: "long",
    prompt: "Name something people secretly do when they think nobody at the office is watching them",
    answers: [
      ["Online shopping during meetings", 22],
      ["Take a very long lunch break", 18],
      ["Nap in the car", 14],
      ["Eat a coworker's labelled leftovers", 12],
      ["Check social media", 10],
      ["Sing along to headphones", 8],
      ["Rearrange the desk", 6],
      ["Leave early", 4],
    ].map(([label, points], i) => ({ id: `l${i}`, label: label as string, points: points as number, aliases: [] })),
  };
  return p;
}

function fourAnswerPack(): Pack {
  const p = structuredClone(STARTER_PACK);
  p.main[3] = { ...p.main[3], answers: p.main[3].answers.slice(0, 4) };
  return p;
}

function toFmSetup() {
  let s = game();
  s = host(s, { type: "start" }, { type: "adjustScore", team: "B", delta: 240 });
  s = winFaceoff(s, "B");
  for (const a of s.pack.main[0].answers.slice(1)) s = host(s, { type: "reveal", answerId: a.id });
  return host(s, { type: "next" });
}

function toFastMoney() {
  return host(toFmSetup(), { type: "fmBegin", players: ["Ada", "Ben"], secondPlayerAway: true });
}

function fmPlayer1Done() {
  let s = toFastMoney();
  s = apply(s, HOST, { type: "fmStartClock" }, 0);
  ["December", "Ketchup", "Party", "Bike", "Library"].forEach((t, i) => (s = apply(s, HOST, { type: "fmCapture", question: i, text: t }, 1000 + i)));
  return host(s, { type: "fmJudge", question: 4, judgement: "none" }, { type: "fmConfirmJudging" });
}

export interface DisplayFixture {
  id: string;
  label: string;
  view: PublicView;
  now: number;
  /** Show the state's cue overlay (strike X, buzz banner, ...). */
  cue?: boolean;
}

export interface PhoneFixture {
  id: string;
  label: string;
  view: TeamView;
  team: TeamId;
  online: boolean;
  pending: boolean;
}

export function displayFixtures(): DisplayFixture[] {
  const out: DisplayFixture[] = [];
  const add = (id: string, label: string, s: GameState, now = 0, presence = ALL, cue = false) => out.push({ id, label, view: publicView(s, presence), now, cue });

  const open = createGame({ roomId: "fixture", code: "K7QPM", pack: STARTER_PACK, prize: "Pizza night", now: 0 });
  add("lobby-waiting", "Lobby: no teams yet", open, 0, { A: false, B: false, display: true });
  add("lobby-one", "Lobby: one team joined", apply(open, SYS, { type: "claimTeam", team: "A", name: "Lions", avatar: "lion" }), 0, { A: true, B: false, display: true });
  add("lobby-ready", "Lobby: both connected", game(), 0, ALL);
  add("lobby-long", "Lobby: long team names", game(STARTER_PACK, ["The Extremely Competitive Okonkwo Family", "Grandma's Favourite Grandchildren"]));

  let s = host(game(), { type: "start" });
  add("board-hidden", "Face-off: question hidden until read", s);
  s = host(s, { type: "showQuestion", visible: true });
  add("board-empty", "Board: empty, face-off ready", s);
  s = host(s, { type: "openBuzzers" });
  add("board-open", "Face-off: buzzers open", s);
  const timed = apply(s, HOST, { type: "clockStart", seconds: 10 }, 0);
  add("clock-running", "Answer clock: 7 seconds left", timed, 3000);
  add("clock-urgent", "Answer clock: last 3 seconds", timed, 7500);
  add("clock-time", "Answer clock: Time!", apply(timed, SYS, { type: "clockTimeout" }, 10000), 10000);
  s = buzz(s, "B");
  add("faceoff-buzzed", "Face-off: Tigers buzzed first", s);
  add("buzz-cue", "Buzz cue overlay", s, 0, ALL, true);
  s = host(s, { type: "faceoffJudge", answerId: ans(s, 3) });
  add("faceoff-second", "Face-off: other team answering", s);
  s = host(s, { type: "faceoffJudge", answerId: ans(s, 2) }, { type: "playOrPass", choice: "play" }, { type: "reveal", answerId: ans(s, 5) }, { type: "strike" }, { type: "strike" });
  add("partial-2-strikes", "Partly revealed, 2 strikes", s);
  add("strike-cue", "Strike cue overlay", s, 0, ALL, true);
  s = host(s, { type: "strike" });
  add("steal-open", "Three strikes: steal open", s);
  const stolen = host(s, { type: "stealJudge", answerId: ans(s, 1) });
  add("steal-success", "Steal succeeds", stolen);
  add("steal-failed", "Steal fails", host(s, { type: "stealJudge", answerId: null }, { type: "revealRemaining" }));

  let l = host(game(longPack(), ["The Extremely Competitive Okonkwo Family", "Grandma's Favourite Grandchildren"]), { type: "start" });
  l = winFaceoff(l, "A");
  for (const a of l.pack.main[0].answers.slice(1, 6)) l = host(l, { type: "reveal", answerId: a.id });
  add("long-labels", "Long labels, 8 answers", l);

  let f = host(game(fourAnswerPack()), { type: "start" });
  f = strikeOutRound(f, "A");
  f = strikeOutRound(f, "B");
  f = winFaceoff(f, "B");
  add("triple-4", "Triple round, 4 answers (one column)", f);

  let sd = host(game(), { type: "start" });
  for (let i = 0; i < 4; i++) sd = strikeOutRound(sd, i % 2 === 0 ? "A" : "B");
  sd = host(sd, { type: "showQuestion", visible: true }, { type: "openBuzzers" });
  sd = buzz(sd, "A");
  add("sudden-death", "Sudden Death: Lions buzzed", sd);
  sd = host(sd, { type: "sdJudge", hit: false }, { type: "sdJudge", hit: true });
  add("sudden-death-won", "Sudden Death: won", sd);

  add("fm-intro", "Fast Money: intro", toFmSetup());
  return out;
}

export function fastMoneyFixtures(): DisplayFixture[] {
  const out: DisplayFixture[] = [];
  const add = (id: string, label: string, s: GameState, now = 0) => out.push({ id, label, view: publicView(s, ALL), now });

  let s = toFastMoney();
  add("fm-p1-ready", "P1 ready (20s)", s);
  s = apply(s, HOST, { type: "fmStartClock" }, 0);
  s = apply(s, HOST, { type: "fmCapture", question: 0, text: "December" }, 2000);
  add("fm-p1-running", "P1 clock running", s, 6200);
  add("fm-p1-urgent", "P1 last 5 seconds", s, 16500);

  let p = fmPlayer1Done();
  add("fm-p1-scoring", "P1 reveal: nothing shown yet", p);
  for (let i = 0; i < 5; i++) p = host(p, { type: "fmRevealNext" });
  add("fm-p1-partial", "P1 reveal: partly revealed", p);
  for (let i = 0; i < 5; i++) p = host(p, { type: "fmRevealNext" });
  add("fm-p1-done", "P1 reveal: complete", p);
  p = host(p, { type: "fmHideFirst" }, { type: "fmStartSecond", secondPlayerBack: true });
  p = apply(p, HOST, { type: "fmStartClock" }, 0);
  p = apply(p, HOST, { type: "fmCapture", question: 0, text: "December" }, 1000);
  add("fm-p2-running", "P2 clock running (P1 hidden)", p, 9000);
  ["July", "Mustard", "Cake", "Car", "Church"].forEach((t, i) => (p = apply(p, HOST, { type: "fmCapture", question: i, text: t }, 2000 + i)));
  p = host(p, { type: "fmJudge", question: 3, judgement: "duplicate" }, { type: "fmConfirmJudging" });
  for (let i = 0; i < 6; i++) p = host(p, { type: "fmRevealNext" });
  add("fm-p2-partial", "P2 reveal: partly revealed", p);
  while (p.stage === "fmReveal") p = host(p, { type: "fmRevealNext" });
  add("final-won", "Final: bonus won", p);

  let lost = fmPlayer1Done();
  while (lost.fastMoney!.turns[0].responses.some((r) => r!.revealStep < 2)) lost = host(lost, { type: "fmRevealNext" });
  lost = host(lost, { type: "fmHideFirst" }, { type: "fmStartSecond", secondPlayerBack: true });
  lost = apply(lost, HOST, { type: "fmStartClock" }, 0);
  lost = apply(lost, HOST, { type: "fmCapture", question: 2, text: "Card" }, 1000);
  lost = host(lost, { type: "fmEndTurn" }, { type: "fmConfirmJudging" });
  while (lost.stage === "fmReveal") lost = host(lost, { type: "fmRevealNext" });
  add("final-lost", "Final: bonus missed", lost);
  return out;
}

export function phoneFixtures(): PhoneFixture[] {
  const out: PhoneFixture[] = [];
  const add = (id: string, label: string, s: GameState, team: TeamId, online = true, pending = false) =>
    out.push({ id, label, view: teamView(s, ALL, team), team, online, pending });

  const lobby = game();
  add("phone-lobby", "Joined, in lobby", lobby, "A");
  let s = host(lobby, { type: "start" });
  add("phone-waiting", "Waiting for face-off", s, "B");
  s = host(s, { type: "openBuzzers" });
  add("phone-open-a", "Buzz now (Team A)", s, "A");
  add("phone-open-b", "Buzz now (Team B)", s, "B");
  add("phone-sent", "Buzz sent (awaiting server)", s, "A", true, true);
  const won = buzz(s, "A");
  add("phone-first", "You buzzed first", won, "A");
  add("phone-other", "Other team buzzed first", won, "B");
  add("phone-reconnecting", "Reconnecting", won, "B", false);
  return out;
}
