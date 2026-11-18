import type { IncomingMessage, ServerResponse } from "node:http";
import { networkInterfaces } from "node:os";
import QRCode from "qrcode";
import { z } from "zod";
import { isPlayable, validatePack } from "../src/shared/pack.ts";
import { DEFAULT_RULES, gameRulesSchema, packFitsRules } from "../src/shared/rules.ts";
import { isTeamId, hash, modTokenFrom, MOD_COOKIE, setCookie, teamCookie, teamTokenFrom, token } from "./auth.ts";
import type { TeamId } from "../src/shared/types.ts";
import type { PackStore } from "./packs.ts";
import type { RoomManager } from "./rooms.ts";

// Plain JSON endpoints that need cookies (create room, claim slot, packs).
// Realtime game traffic goes over Socket.IO (see socket.ts).

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function reply(res: ServerResponse, status: number, body: unknown): true {
  send(res, status, body);
  return true;
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage, limit = 512 * 1024): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > limit) throw new HttpError(413, "Request too large.");
    chunks.push(chunk as Buffer);
  }
  if (!size) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "Invalid JSON.");
  }
}

function body<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? "Invalid request.");
  return r.data;
}

/** Rejects cross-site form posts: mutations must come from our own origin. */
function checkOrigin(req: IncomingMessage) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.origin;
  if (!origin) return; // same-origin fetches from some browsers omit it
  const host = req.headers["x-forwarded-host"] ?? req.headers.host;
  try {
    if (new URL(origin).host !== host) throw new HttpError(403, "Cross-site request rejected.");
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(403, "Bad origin.");
  }
}

/** Gets (or issues) this device's moderator credential. */
function moderator(req: IncomingMessage, res: ServerResponse): string {
  let raw = modTokenFrom(req);
  if (!raw || raw.length < 20) {
    raw = token();
    setCookie(req, res, MOD_COOKIE, raw, 90);
  }
  return hash(raw);
}

/** Base URL phones should use. Swaps localhost for the LAN address so the QR works. */
export function publicBaseUrl(req: IncomingMessage): string {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, "");
  const proto = String(req.headers["x-forwarded-proto"] ?? "http").split(",")[0].trim();
  const hostHeader = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "localhost");
  const url = new URL(`${proto}://${hostHeader}`);
  if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    const lan = lanAddress();
    if (lan) url.hostname = lan;
  }
  return url.origin;
}

/**
 * The address phones on the same Wi-Fi can reach. Skips virtual adapters
 * (WSL, Docker, VPNs, VMs) and prefers home/office ranges.
 */
function lanAddress(): string | null {
  const virtual = /vethernet|wsl|docker|virtualbox|vmware|hyper-v|loopback|tailscale|zerotier|vpn/i;
  const candidates: { address: string; score: number }[] = [];
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const ni of list ?? []) {
      if (ni.family !== "IPv4" || ni.internal || ni.address.startsWith("169.254.")) continue;
      let score = virtual.test(name) ? 0 : 10;
      if (ni.address.startsWith("192.168.")) score += 3;
      else if (ni.address.startsWith("10.")) score += 2;
      else if (/^172\.(1[6-9]|2\d|3[01])\./.test(ni.address)) score += 1;
      candidates.push({ address: ni.address, score });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address ?? null;
}

const teamName = z.string().trim().min(1, "Name both teams.").max(30);

export function createApi(rooms: RoomManager, packs: PackStore) {
  return async function handleApi(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
    const url = new URL(req.url ?? "/", "http://x");
    const p = url.pathname;
    if (!p.startsWith("/api/")) return false;
    const m = req.method ?? "GET";
    const parts = p.split("/").filter(Boolean); // ["api", ...]

    try {
      checkOrigin(req);

      // ----- moderator -----
      if (p === "/api/host/session" && m === "GET") {
        const mod = moderator(req, res);
        return reply(res, 200, { rooms: rooms.roomsFor(mod), packs: packs.list(mod) });
      }

      if (p === "/api/host/rooms" && m === "POST") {
        const mod = moderator(req, res);
        const input = body(
          z.object({ packId: z.string(), teamNames: z.tuple([teamName, teamName]).optional(), prize: z.string().trim().max(80).default(""), rules: gameRulesSchema.optional() }),
          await readJson(req),
        );
        if (input.teamNames && input.teamNames[0].toLowerCase() === input.teamNames[1].toLowerCase()) throw new HttpError(400, "Give the teams different names.");
        const found = packs.get(mod, input.packId);
        if (!found) throw new HttpError(404, "Pack not found.");
        if (!isPlayable(found.pack)) throw new HttpError(400, "That pack has validation errors. Fix them in the editor first.");
        const rules = input.rules ?? DEFAULT_RULES;
        const misfit = packFitsRules(found.pack.main.length, rules);
        if (misfit) throw new HttpError(400, misfit);
        const created = rooms.create({ ownerHash: mod, pack: found.pack, teamNames: input.teamNames, prize: input.prize, rules });
        return reply(res, 200, created);
      }

      if (p === "/api/host/recover" && m === "POST") {
        const mod = moderator(req, res);
        const input = body(z.object({ code: z.string().min(3).max(10), recoveryCode: z.string().min(4).max(16) }), await readJson(req));
        const roomId = rooms.recover(input.code, input.recoveryCode, mod);
        if (!roomId) throw new HttpError(403, "Room code or recovery code is wrong.");
        return reply(res, 200, { roomId });
      }

      if (p === "/api/host/packs" && m === "GET") {
        return reply(res, 200, { packs: packs.list(moderator(req, res)) });
      }

      if (p === "/api/host/packs" && m === "POST") {
        const mod = moderator(req, res);
        const input = body(
          z.union([
            z.object({ kind: z.literal("blank") }),
            z.object({ kind: z.literal("copy"), id: z.string() }),
            z.object({ kind: z.literal("import"), json: z.unknown() }),
          ]),
          await readJson(req),
        );
        const r = packs.create(mod, input as never);
        if ("error" in r) throw new HttpError(400, r.error ?? "Could not create pack.");
        return reply(res, 200, { pack: r.pack, issues: validatePack(r.pack) });
      }

      if (parts[1] === "host" && parts[2] === "packs" && parts[3] && parts.length === 4) {
        const mod = moderator(req, res);
        const id = decodeURIComponent(parts[3]);
        if (m === "GET") {
          const found = packs.get(mod, id);
          if (!found) throw new HttpError(404, "Pack not found.");
          return reply(res, 200, { ...found, issues: validatePack(found.pack) });
        }
        if (m === "PUT") {
          const r = packs.save(mod, id, await readJson(req));
          if ("error" in r) throw new HttpError(400, r.error);
          return reply(res, 200, { pack: r.pack, issues: validatePack(r.pack) });
        }
        if (m === "DELETE") {
          packs.delete(mod, id);
          return reply(res, 200, { ok: true });
        }
      }

      // ----- players -----
      if (parts[1] === "join" && parts[2]) {
        const roomId = rooms.idForCode(decodeURIComponent(parts[2]));
        const state = roomId ? rooms.get(roomId) : null;
        if (!roomId || !state) throw new HttpError(404, "No game with that code.");

        if (parts.length === 3 && m === "GET") {
          const yourTeam = rooms.teamForToken(roomId, teamTokenFrom(req, roomId));
          return reply(res, 200, {
            roomId,
            code: state.code,
            yourTeam,
            stage: state.stage,
            teams: {
              A: { name: state.teams.A.name, claimed: state.teams.A.claimed, named: state.teams.A.named !== false },
              B: { name: state.teams.B.name, claimed: state.teams.B.claimed, named: state.teams.B.named !== false },
            },
          });
        }
        if (parts[3] === "claim" && m === "POST") {
          const input = body(z.object({ team: z.string().optional(), name: z.string().max(60).optional() }), await readJson(req));
          if (input.team !== undefined && !isTeamId(input.team)) throw new HttpError(400, "Pick a team.");
          if (input.team === undefined && input.name === undefined) throw new HttpError(400, "Enter your team name.");
          const existing = rooms.teamForToken(roomId, teamTokenFrom(req, roomId));
          if (existing) return reply(res, 200, { roomId, team: existing });
          const r = await rooms.claimTeam(roomId, { team: input.team as TeamId | undefined, name: input.name });
          if (!r.ok) throw new HttpError(r.code === "name" ? 400 : 409, r.error);
          setCookie(req, res, teamCookie(roomId), r.token, 2);
          return reply(res, 200, { roomId, team: r.team });
        }
      }

      // ----- display -----
      if (parts[1] === "display" && parts[2] && parts[3] === "join" && m === "GET") {
        const state = rooms.get(decodeURIComponent(parts[2]));
        if (!state) throw new HttpError(404, "Room not found.");
        const joinUrl = `${publicBaseUrl(req)}/join/${state.code}`;
        const qrSvg = await QRCode.toString(joinUrl, { type: "svg", margin: 4, errorCorrectionLevel: "M" });
        return reply(res, 200, { code: state.code, joinUrl, qrSvg });
      }

      throw new HttpError(404, "Not found.");
    } catch (e) {
      if (e instanceof HttpError) send(res, e.status, { error: e.message });
      else {
        console.error(e);
        send(res, 500, { error: "Server error." });
      }
      return true;
    }
  };
}
