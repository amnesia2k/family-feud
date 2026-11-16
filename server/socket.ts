import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { envelopeSchema, hostCommandSchema, teamCommandSchema, type Ack } from "../src/shared/protocol.ts";
import type { GameState, TeamId } from "../src/shared/types.ts";
import { hostView, publicView, teamView } from "../src/shared/views.ts";
import { hash, isTeamId, modTokenFrom, teamTokenFrom } from "./auth.ts";
import type { RoomManager } from "./rooms.ts";

type Role = "host" | "team" | "display";
interface SocketData {
  role: Role;
  roomId: string;
  team?: TeamId;
}

const channel = (roomId: string, role: Role, team?: TeamId) => (role === "team" ? `${roomId}:team:${team}` : `${roomId}:${role}`);

export function attachSockets(httpServer: HttpServer, rooms: RoomManager) {
  const io = new Server(httpServer, {
    path: "/socket.io",
    // Leave other upgrade requests (Next.js dev HMR) alone.
    destroyUpgrade: false,
    serveClient: false,
    pingInterval: 10_000,
    pingTimeout: 8_000,
  });

  const snapshotFor = (data: SocketData, state: GameState) => {
    const presence = rooms.presence(data.roomId);
    const view =
      data.role === "host" ? hostView(state, presence) : data.role === "team" ? teamView(state, presence, data.team!) : publicView(state, presence);
    return { view, serverNow: Date.now() };
  };

  function broadcast(state: GameState) {
    const presence = rooms.presence(state.roomId);
    const now = Date.now();
    io.to(channel(state.roomId, "host")).emit("snapshot", { view: hostView(state, presence), serverNow: now });
    io.to(channel(state.roomId, "display")).emit("snapshot", { view: publicView(state, presence), serverNow: now });
    for (const t of ["A", "B"] as const) {
      io.to(channel(state.roomId, "team", t)).emit("snapshot", { view: teamView(state, presence, t), serverNow: now });
    }
  }

  rooms.onChange = broadcast;
  rooms.onTeamRevoked = (roomId, team) => {
    const ch = channel(roomId, "team", team);
    io.to(ch).emit("revoked");
    io.in(ch).disconnectSockets(true);
  };

  // Authenticate every connection against its role and room.
  io.use((socket, next) => {
    const auth = socket.handshake.auth as { role?: string; roomId?: string };
    const roomId = typeof auth.roomId === "string" ? auth.roomId : "";
    const state = roomId ? rooms.get(roomId) : null;
    if (!state) return next(new Error("room-not-found"));
    const req = socket.request;
    if (auth.role === "host") {
      const raw = modTokenFrom(req);
      if (!raw || !rooms.isHost(roomId, hash(raw))) return next(new Error("not-host"));
      socket.data = { role: "host", roomId };
    } else if (auth.role === "team") {
      const team = rooms.teamForToken(roomId, teamTokenFrom(req, roomId));
      if (!team) return next(new Error("not-team"));
      socket.data = { role: "team", roomId, team };
    } else if (auth.role === "display") {
      socket.data = { role: "display", roomId };
    } else {
      return next(new Error("bad-role"));
    }
    next();
  });

  io.on("connection", (socket: Socket) => {
    const data = socket.data as SocketData;
    const { roomId } = data;
    socket.join(channel(roomId, data.role, data.team));

    const who = data.role === "team" ? data.team! : data.role === "display" ? "display" : null;
    const state = rooms.get(roomId)!;
    if (who && rooms.adjustPresence(roomId, who, 1)) broadcast(state);
    else socket.emit("snapshot", snapshotFor(data, state));

    socket.on("disconnect", () => {
      if (who && rooms.adjustPresence(roomId, who, -1)) {
        const s = rooms.get(roomId);
        if (s) broadcast(s);
      }
    });

    // Clock sync: client sends its time, server replies with its own.
    socket.on("time", ((ack: (now: number) => void) => {
      if (typeof ack === "function") ack(Date.now());
    }));

    socket.on("sync", ((ack: (snap: unknown) => void) => {
      const s = rooms.get(roomId);
      if (s && typeof ack === "function") ack(snapshotFor(data, s));
    }));

    socket.on("command", (async (raw: unknown, ack: (a: Ack) => void) => {
      const reply = typeof ack === "function" ? ack : () => {};
      const env = envelopeSchema.safeParse(raw);
      if (!env.success) return reply({ ok: false, error: "Malformed command.", code: "invalid" });
      const { actionId, stageId, command } = env.data;

      if (data.role === "host") {
        // Re-check moderator authority on every mutation.
        const rawMod = modTokenFrom(socket.request);
        if (!rawMod || !rooms.isHost(roomId, hash(rawMod))) return reply({ ok: false, error: "Not authorized.", code: "forbidden" });
        const cmd = hostCommandSchema.safeParse(command);
        if (!cmd.success) return reply({ ok: false, error: "Unknown or invalid command.", code: "invalid" });
        if (stageId === undefined) return reply({ ok: false, error: "Missing stage.", code: "stale" });
        return reply(await rooms.dispatch(roomId, { role: "host" }, cmd.data, { actionId: `h:${actionId}`, stageId }));
      }
      if (data.role === "team") {
        const team = rooms.teamForToken(roomId, teamTokenFrom(socket.request, roomId));
        if (!team || team !== data.team) {
          socket.disconnect(true);
          return reply({ ok: false, error: "This phone no longer holds a team slot.", code: "forbidden" });
        }
        const cmd = teamCommandSchema.safeParse(command);
        if (!cmd.success) return reply({ ok: false, error: "Teams can only buzz.", code: "forbidden" });
        return reply(await rooms.dispatch(roomId, { role: "team", team }, cmd.data, { actionId: `t${team}:${actionId}` }));
      }
      return reply({ ok: false, error: "The display is read-only.", code: "forbidden" });
    }));

    socket.on("release", (async (raw: { team?: unknown }, ack: (a: Ack) => void) => {
      const reply = typeof ack === "function" ? ack : () => {};
      if (data.role !== "host") return reply({ ok: false, error: "Not authorized.", code: "forbidden" });
      const rawMod = modTokenFrom(socket.request);
      if (!rawMod || !rooms.isHost(roomId, hash(rawMod))) return reply({ ok: false, error: "Not authorized.", code: "forbidden" });
      if (!isTeamId(raw?.team)) return reply({ ok: false, error: "Pick a team.", code: "invalid" });
      reply(await rooms.releaseTeam(roomId, raw.team));
    }));
  });

  return io;
}
