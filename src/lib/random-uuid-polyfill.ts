/**
 * Browsers only offer `crypto.randomUUID` on secure pages (HTTPS or
 * localhost). Phones testing over Wi-Fi open http://<laptop-ip>:3000, where
 * it is missing, and @convex-dev/presence calls it on every team phone and
 * board, crashing the page. `getRandomValues` works on any page, so fill the
 * gap with an RFC 4122 version 4 UUID built from it. A no-op where the real
 * one exists, which is every production page.
 */

type Uuid = `${string}-${string}-${string}-${string}-${string}`;

function randomUuidV4(): Uuid {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // RFC 4122 variant
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

if (typeof crypto !== "undefined" && typeof crypto.randomUUID !== "function") {
  Object.defineProperty(crypto, "randomUUID", { value: randomUuidV4, configurable: true, writable: true });
}

export {};
