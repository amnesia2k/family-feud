"use client";

import { useSyncExternalStore } from "react";
import { MODE_STORAGE_KEY } from "./storage-keys.ts";

/**
 * Light or dark is each device's own choice (decision U6): it follows the
 * device's setting until someone picks one, then remembers it here. Never
 * saved to the account, so a guest's phone and the host's laptop can differ.
 */

export type ModePreference = "light" | "dark" | "system";
export type Mode = "light" | "dark";

const CHANGE_EVENT = "pd-mode-change";
const DARK_QUERY = "(prefers-color-scheme: dark)";

export function readPreference(): ModePreference {
  try {
    const stored = localStorage.getItem(MODE_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

function resolve(preference: ModePreference): Mode {
  if (preference !== "system") return preference;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

/** Set <html data-mode> from the stored preference and the device setting. */
export function applyMode() {
  document.documentElement.dataset.mode = resolve(readPreference());
}

export function setPreference(preference: ModePreference) {
  try {
    if (preference === "system") localStorage.removeItem(MODE_STORAGE_KEY);
    else localStorage.setItem(MODE_STORAGE_KEY, preference);
  } catch {
    // Not remembered, but this page still switches.
  }
  applyMode();
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(DARK_QUERY);
  // The device switched (e.g. at sunset) or another tab changed the choice.
  const sync = () => {
    applyMode();
    onChange();
  };
  media.addEventListener("change", sync);
  window.addEventListener("storage", sync);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    media.removeEventListener("change", sync);
    window.removeEventListener("storage", sync);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** The stored preference and the mode actually showing; light on the server. */
export function useMode(): { preference: ModePreference; mode: Mode } {
  const preference = useSyncExternalStore(subscribe, readPreference, () => "system" as const);
  const mode = useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dataset.mode === "dark" ? "dark" : "light"),
    () => "light" as const,
  );
  return { preference, mode };
}
