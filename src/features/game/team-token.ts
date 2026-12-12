"use client";

import { useSyncExternalStore } from "react";

/**
 * A team phone's secret for one game, kept in this browser. It replaces the
 * old HttpOnly cookie: Convex receives it as an argument and compares hashes.
 * Keyed by room code because the join screen starts from the code.
 */
export interface TeamPass {
  roomId: string;
  token: string;
}

const key = (code: string) => `ff:team:${code.trim().toUpperCase()}`;
/** Fired on this tab when a pass changes ("storage" only fires in other tabs). */
const CHANGED = "ff:team-pass";

export function saveTeamPass(code: string, pass: TeamPass) {
  try {
    localStorage.setItem(key(code), JSON.stringify(pass));
  } catch {
    // Storage blocked: the phone still plays this session, but a reload loses the slot.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function clearTeamPass(code: string) {
  try {
    localStorage.removeItem(key(code));
  } catch {
    /* nothing to clear */
  }
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

function readRaw(code: string): string | null {
  try {
    return localStorage.getItem(key(code));
  } catch {
    return null;
  }
}

/** This phone's pass for a game, or null. Undefined during server render. */
export function useTeamPass(code: string): TeamPass | null | undefined {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(code),
    () => undefined,
  );
  if (raw === undefined) return undefined;
  try {
    const pass = raw ? (JSON.parse(raw) as Partial<TeamPass>) : null;
    return pass?.roomId && pass.token ? { roomId: pass.roomId, token: pass.token } : null;
  } catch {
    return null; // old or damaged data: treat as no pass
  }
}
