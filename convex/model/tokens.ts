// Random secrets and short codes. Uses Web Crypto, which the Convex runtime
// provides, rather than Math.random (seeded and predictable inside Convex).

/** Unambiguous letters and digits for codes people read off a TV (no 0/O, 1/I/L). */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Length of a room code: 31^5 ≈ 28.6 million codes. */
export const ROOM_CODE_LENGTH = 5;

/** Bytes in a team phone's token: 192 bits, not guessable. */
const TOKEN_BYTES = 24;

function randomBytes(count: number): Uint8Array {
  const bytes = new Uint8Array(count);
  crypto.getRandomValues(bytes);
  return bytes;
}

/** A secret a phone keeps to prove it holds a team slot. URL-safe. */
export function newToken(): string {
  return Array.from(randomBytes(TOKEN_BYTES), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** A room code like "K7QZM". */
export function newRoomCode(length = ROOM_CODE_LENGTH): string {
  return Array.from(randomBytes(length), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

/** Hex SHA-256, used to store tokens without storing the token itself. */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
