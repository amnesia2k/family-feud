"use client";

// One place a screen can hold the browser's Back (or Forward) button, e.g. a
// pack builder asking "leave without saving?".
//
// Why it lives here, rendered by the root layout: Next's router handles Back
// in its own popstate listener and re-renders at once (React renders popstate
// updates synchronously), so the screen is already unmounted before a
// listener it adds later can run. Event listeners on one target run in the
// order they were added, so this one is added when the layout's code first
// loads, before the router's (added in an effect after hydration), and it
// stops the router from seeing a Back the screen wants to hold.

/** Returns true to hold this Back: the router won't see it, and the screen deals with it. */
export type BackHandler = (event: PopStateEvent) => boolean;

let handler: BackHandler | null = null;

/** Hold Back presses with `next`, or let them through again with null. Returns a function that undoes it. */
export function setBackHandler(next: BackHandler | null): () => void {
  handler = next;
  return () => {
    if (handler === next) handler = null;
  };
}

if (typeof window !== "undefined") {
  window.addEventListener(
    "popstate",
    (event) => {
      if (handler?.(event)) event.stopImmediatePropagation();
    },
    true,
  );
}

/** Rendered once in the root layout, so this module (and its listener) loads before the router starts. */
export function BackGate() {
  return null;
}
