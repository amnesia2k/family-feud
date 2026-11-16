import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { TeamId } from "../src/shared/types.ts";

// Opaque credentials. Only SHA-256 hashes are stored; the raw token lives in
// an HttpOnly cookie on the device that owns it.

export const MOD_COOKIE = "crowd_mod";
export const teamCookie = (roomId: string) => `crowd_team_${roomId}`;

export function token(bytes = 24): string {
  return randomBytes(bytes).toString("base64url");
}

export function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function shortCode(length = 5): string {
  const bytes = randomBytes(length);
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

export function isSecureRequest(req: IncomingMessage): boolean {
  const proto = String(req.headers["x-forwarded-proto"] ?? "").split(",")[0].trim();
  if (proto) return proto === "https";
  return Boolean((req.socket as { encrypted?: boolean }).encrypted);
}

export function setCookie(req: IncomingMessage, res: ServerResponse, name: string, value: string, maxAgeDays = 30) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeDays * 86400}`,
  ];
  // Secure whenever the request arrived over HTTPS (directly or via a proxy).
  // Plain-HTTP LAN rehearsals get a non-Secure cookie so they still work.
  if (isSecureRequest(req)) parts.push("Secure");
  const prev = res.getHeader("Set-Cookie");
  const list = Array.isArray(prev) ? prev : prev ? [String(prev)] : [];
  res.setHeader("Set-Cookie", [...list, parts.join("; ")]);
}

export function modTokenFrom(req: IncomingMessage): string | null {
  return parseCookies(req.headers.cookie)[MOD_COOKIE] ?? null;
}

export function teamTokenFrom(req: IncomingMessage, roomId: string): string | null {
  return parseCookies(req.headers.cookie)[teamCookie(roomId)] ?? null;
}

export const isTeamId = (v: unknown): v is TeamId => v === "A" || v === "B";
