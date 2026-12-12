"use client";

import type { CueKind } from "@/games/survey-says/types.ts";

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

/**
 * Master bus: a compressor so stacked cues stay loud on room speakers without
 * clipping. Built once per audio context.
 */
let bus: AudioNode | null = null;
function out(): AudioNode | null {
  if (!ctx) return null;
  if (!bus) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 8;
    comp.ratio.value = 4;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    const master = ctx.createGain();
    master.gain.value = 0.9;
    comp.connect(master).connect(ctx.destination);
    bus = comp;
  }
  return bus;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", gain = 0.25) {
  const dest = out();
  if (!ctx || !dest) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

/**
 * The classic game-show buzz-in: two detuned square waves, chopped by a fast
 * amplitude wobble for the electric "BZZZT", through a low-pass to take the
 * edge off. Flat and loud, then a quick cut.
 */
function buzzer(start: number, dur: number, gain = 0.32) {
  const dest = out();
  if (!ctx || !dest) return;
  const t = ctx.currentTime + start;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2400;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.015);
  amp.gain.setValueAtTime(gain, t + dur - 0.06);
  amp.gain.linearRampToValueAtTime(0, t + dur);
  // Wobble: a 50 Hz LFO modulating a second gain stage between ~0.4 and 1.
  const wobble = ctx.createGain();
  wobble.gain.value = 0.7;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 50;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.3;
  lfo.connect(lfoDepth).connect(wobble.gain);
  for (const [f, type] of [
    [196, "square"],
    [201, "square"],
    [98, "sawtooth"],
  ] as [number, OscillatorType][]) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = f;
    osc.connect(wobble);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  wobble.connect(filter).connect(amp).connect(dest);
  lfo.start(t);
  lfo.stop(t + dur + 0.05);
}

/** A brassy chord stab: stacked sawtooths through a closing low-pass. */
function brass(freqs: number[], start: number, dur: number, gain = 0.09) {
  const dest = out();
  if (!ctx || !dest) return;
  const t = ctx.currentTime + start;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 1.5;
  filter.frequency.setValueAtTime(900, t);
  filter.frequency.linearRampToValueAtTime(3800, t + 0.06);
  filter.frequency.exponentialRampToValueAtTime(1400, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.03);
  g.gain.setValueAtTime(gain, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  filter.connect(g).connect(dest);
  for (const f of freqs) {
    for (const detune of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = f;
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }
  }
}

let noise: AudioBuffer | null = null;
function noiseBuffer(): AudioBuffer | null {
  if (!ctx) return null;
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

/** Crowd applause: many short band-passed noise claps, swelling then fading. */
function applause(start: number, dur: number, gain = 0.22) {
  const dest = out();
  const buf = noiseBuffer();
  if (!ctx || !dest || !buf) return;
  const t0 = ctx.currentTime + start;
  const claps = Math.round(dur * 70);
  for (let i = 0; i < claps; i++) {
    const at = t0 + Math.random() * dur;
    // Louder in the middle, fading out at the end.
    const pos = (at - t0) / dur;
    const level = gain * Math.min(1, pos * 5) * (1 - pos * 0.8) * (0.5 + Math.random() * 0.5);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 900 + Math.random() * 2200;
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.05 + Math.random() * 0.04);
    src.connect(bp).connect(g).connect(dest);
    src.start(at, Math.random() * 0.8, 0.12);
  }
}

/** Short triumphant fanfare: da-da-da-DAAA on a major chord, with applause. */
function fanfare(big: boolean) {
  const C = [261.6, 329.6, 392];
  const F = [349.2, 440, 523.3];
  const G = [392, 493.9, 587.3];
  const hiC = [523.3, 659.3, 784];
  brass(C, 0, 0.16);
  brass(C, 0.17, 0.16);
  brass(C, 0.34, 0.16);
  if (big) {
    brass(F, 0.52, 0.3);
    brass(G, 0.84, 0.3);
    brass(hiC, 1.16, 1.4, 0.11);
    [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 1.16 + i * 0.07, 1.2, "triangle", 0.08));
    applause(0.9, 3.6, 0.26);
  } else {
    brass(hiC, 0.52, 1.0, 0.1);
    tone(1046.5, 0.52, 0.9, "triangle", 0.07);
    applause(0.5, 2.4, 0.2);
  }
}

export function playCue(kind: CueKind) {
  if (!ctx || ctx.state !== "running") return;
  switch (kind) {
    case "buzz":
      buzzer(0, 0.75);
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
      fanfare(false);
      break;
    case "win":
      fanfare(true);
      break;
    case "timeout":
      // A lower, longer horn than the buzz-in so the two never get confused.
      tone(300, 0, 1.0, "sawtooth", 0.2);
      tone(150, 0, 1.0, "square", 0.12);
      break;
  }
}
