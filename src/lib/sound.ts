"use client";

import type { CueKind } from "@/shared/types.ts";

// Synthesized cues so the app ships no audio assets.

let ctx: AudioContext | null = null;

export function unlockAudio(): boolean {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return true;
  } catch {
    return false;
  }
}

/** True once the browser lets us play sound. */
export function audioRunning(): boolean {
  return ctx?.state === "running";
}

/**
 * Sound on by default. Browsers only allow audio after the page has been
 * clicked, tapped, or a key pressed, so try right away (allowed on some
 * setups) and again on the first interaction anywhere on the page.
 * Calls `onChange` whenever the audio state changes. Returns a cleanup.
 */
export function armAudio(onChange: () => void): () => void {
  unlockAudio();
  if (ctx) ctx.onstatechange = onChange;
  const events = ["pointerdown", "keydown", "touchstart"] as const;
  const unlock = () => {
    unlockAudio();
    if (ctx) ctx.onstatechange = onChange;
    onChange();
    if (audioRunning()) events.forEach((e) => window.removeEventListener(e, unlock, true));
  };
  events.forEach((e) => window.addEventListener(e, unlock, true));
  return () => {
    events.forEach((e) => window.removeEventListener(e, unlock, true));
    if (ctx) ctx.onstatechange = null;
  };
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", gain = 0.25) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function playCue(kind: CueKind) {
  if (!ctx || ctx.state !== "running") return;
  switch (kind) {
    case "buzz":
      tone(220, 0, 0.35, "sawtooth", 0.18);
      tone(330, 0, 0.35, "square", 0.08);
      break;
    case "reveal":
      tone(880, 0, 0.18);
      tone(1318, 0.12, 0.45);
      break;
    case "strike":
      tone(110, 0, 0.6, "square", 0.22);
      tone(116, 0, 0.6, "sawtooth", 0.16);
      break;
    case "duplicate":
      tone(400, 0, 0.12, "square", 0.18);
      tone(400, 0.18, 0.12, "square", 0.18);
      break;
    case "award":
      [523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 0.4, "triangle"));
      break;
    case "win":
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.5, "triangle"));
      break;
    case "timeout":
      tone(300, 0, 1.0, "sawtooth", 0.2);
      break;
  }
}
