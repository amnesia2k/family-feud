// Multi-client checks against the real HTTP API and Socket.IO layer (no Next.js).
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { DEFAULT_RULES } from "../src/shared/rules.ts";
import { io as connect, type Socket } from "socket.io-client";
import type { Ack } from "../src/shared/protocol.ts";
import type { HostView, PublicView, TeamView } from "../src/shared/views.ts";
import { openDb } from "./db.ts";
import { createApi } from "./http.ts";
import { PackStore } from "./packs.ts";
import { RoomManager } from "./rooms.ts";
import { attachSockets } from "./socket.ts";

let server: Server;
let base = "";
let rooms: RoomManager;
let io: ReturnType<typeof attachSockets>;

before(async () => {
  const db = openDb(":memory:");
  rooms = new RoomManager(db);
  const handleApi = createApi(rooms, new PackStore(db));
  server = createServer(async (req, res) => {
    if (!(await handleApi(req, res))) {
      res.statusCode = 404;
      res.end();
    }
  });
  io = attachSockets(server, rooms);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  void io.close();
  server.closeAllConnections();
  server.close();
});

/** A tiny cookie-jar client, one per simulated device. */
class Device {
  cookies = new Map<string, string>();
  sockets: Socket[] = [];
  header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  async call<T>(path: string, method = "GET", body?: unknown): Promise<{ status: number; data: T }> {
    const res = await fetch(base + path, {
      method,
      headers: { cookie: this.header(), ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";");
      const i = kv.indexOf("=");
      this.cookies.set(kv.slice(0, i), kv.slice(i + 1));
    }
    return { status: res.status, data: (await res.json()) as T };
  }
  socket<V>(role: string, roomId: string): Promise<{ socket: Socket; latest: () => V; next: (pred: (v: V) => boolean) => Promise<V> }> {
    const socket = connect(base, { path: "/socket.io", auth: { role, roomId }, extraHeaders: { cookie: this.header() }, transports: ["websocket"], forceNew: true });
    this.sockets.push(socket);
    let latest: V | null = null;
    const waiters: { pred: (v: V) => boolean; resolve: (v: V) => void }[] = [];
    socket.on("snapshot", ({ view }: { view: V }) => {
      latest = view;
      for (const w of [...waiters]) if (w.pred(view)) {
        waiters.splice(waiters.indexOf(w), 1);
        w.resolve(view);
      }
    });
    return new Promise((resolve, reject) => {
      socket.on("connect_error", (e) => reject(e));
      socket.on("snapshot", function first() {
        socket.off("snapshot", first);
        resolve({
          socket,
          latest: () => latest!,
          next: (pred) =>
            latest && pred(latest)
              ? Promise.resolve(latest)
              : new Promise<V>((r, rej) => {
                  waiters.push({ pred, resolve: r });
                  setTimeout(() => rej(new Error("timed out waiting for snapshot")), 3000);
                }),
        });
      });
    });
  }
  close() {
    for (const s of this.sockets) s.disconnect();
  }
}

const command = (socket: Socket, command: unknown, stageId?: number, actionId = Math.random().toString(36).slice(2, 14)) =>
  socket.emitWithAck("command", { actionId, stageId, command }) as Promise<Ack>;

async function setupRoom() {
  const host = new Device();
  const created = await host.call<{ roomId: string; code: string; recoveryCode: string }>("/api/host/rooms", "POST", {
    packId: "starter",
    teamNames: ["Lions", "Tigers"],
    prize: "",
  });
  assert.equal(created.status, 200, JSON.stringify(created.data));
  return { host, ...created.data };
}

describe("room creation and join", () => {
  it("gives distinct slots and refuses an occupied one", async () => {
    const { code, roomId } = await setupRoom();
    const a = new Device();
    const b = new Device();
    const c = new Device();
    assert.equal((await a.call(`/api/join/${code}/claim`, "POST", { team: "A" })).status, 200);
    assert.equal((await c.call(`/api/join/${code}/claim`, "POST", { team: "A" })).status, 409, "third device cannot take an occupied slot");
    assert.equal((await b.call(`/api/join/${code}/claim`, "POST", { team: "B" })).status, 200);
    assert.equal((await c.call(`/api/join/${code}/claim`, "POST", { team: "B" })).status, 409);
    const info = await a.call<{ yourTeam: string }>(`/api/join/${code}`);
    assert.equal(info.data.yourTeam, "A", "refresh recovers the existing slot");
    const display = await new Device().socket<PublicView>("display", roomId);
    assert.ok(display.latest().teams.A.claimed && display.latest().teams.B.claimed);
    a.close();
    b.close();
    display.socket.disconnect();
  });

  it("concurrent claims for the same slot produce exactly one winner", async () => {
    const { code } = await setupRoom();
    const devices = Array.from({ length: 6 }, () => new Device());
    const results = await Promise.all(devices.map((d) => d.call(`/api/join/${code}/claim`, "POST", { team: "A" })));
    assert.equal(results.filter((r) => r.status === 200).length, 1);
  });
});

describe("joining by team name", () => {
  it("each phone names its team and takes the next free slot; a third phone is told the game is full", async () => {
    const host = new Device();
    const { data } = await host.call<{ roomId: string; code: string }>("/api/host/rooms", "POST", { packId: "starter" });
    const [a, b, c] = [new Device(), new Device(), new Device()];
    const ra = await a.call<{ team: string }>(`/api/join/${data.code}/claim`, "POST", { name: "Lions" });
    assert.equal(ra.data.team, "A");
    const dup = await b.call<{ error: string }>(`/api/join/${data.code}/claim`, "POST", { name: "lions" });
    assert.equal(dup.status, 400, "duplicate names are rejected");
    const rb = await b.call<{ team: string }>(`/api/join/${data.code}/claim`, "POST", { name: "Tigers" });
    assert.equal(rb.data.team, "B");
    const full = await c.call<{ error: string }>(`/api/join/${data.code}/claim`, "POST", { name: "Bears" });
    assert.equal(full.status, 409);
    assert.match(full.data.error, /two teams/);
    const info = await c.call<{ teams: Record<string, { name: string; named: boolean }> }>(`/api/join/${data.code}`);
    assert.equal(info.data.teams.A.name, "Lions");
    assert.equal(info.data.teams.B.name, "Tigers");
  });

  it("two phones naming teams at once get different slots", async () => {
    const host = new Device();
    const { data } = await host.call<{ code: string }>("/api/host/rooms", "POST", { packId: "starter" });
    const [a, b] = [new Device(), new Device()];
    const [ra, rb] = await Promise.all([
      a.call<{ team: string }>(`/api/join/${data.code}/claim`, "POST", { name: "Lions" }),
      b.call<{ team: string }>(`/api/join/${data.code}/claim`, "POST", { name: "Tigers" }),
    ]);
    assert.equal(ra.status, 200);
    assert.equal(rb.status, 200);
    assert.notEqual(ra.data.team, rb.data.team);
  });
});

describe("authorization", () => {
  it("guests cannot connect as host or send moderator commands", async () => {
    const { roomId, code } = await setupRoom();
    const guest = new Device();
    await assert.rejects(guest.socket("host", roomId), /not-host/);
    await assert.rejects(guest.socket("team", roomId), /not-team/);
    await guest.call(`/api/join/${code}/claim`, "POST", { team: "A" });
    const team = await guest.socket<TeamView>("team", roomId);
    const ack = await command(team.socket, { type: "start" }, team.latest().stageId);
    assert.equal(ack.ok, false);
    const display = await new Device().socket<PublicView>("display", roomId);
    const dAck = await command(display.socket, { type: "start" }, 1);
    assert.equal(dAck.ok, false);
    guest.close();
    display.socket.disconnect();
  });

  it("public snapshots exclude the answer key", async () => {
    const { roomId } = await setupRoom();
    const display = await new Device().socket<PublicView>("display", roomId);
    const json = JSON.stringify(display.latest());
    assert.ok(!json.includes("Check phone"));
    assert.ok(!json.includes("Name something"));
    display.socket.disconnect();
  });
});

describe("realtime play", () => {
  it("simultaneous buzzes produce one winner; retries and stale buzzes change nothing", async () => {
    const { host, roomId, code } = await setupRoom();
    const a = new Device();
    const b = new Device();
    await a.call(`/api/join/${code}/claim`, "POST", { team: "A" });
    await b.call(`/api/join/${code}/claim`, "POST", { team: "B" });
    const h = await host.socket<HostView>("host", roomId);
    const ta = await a.socket<TeamView>("team", roomId);
    const tb = await b.socket<TeamView>("team", roomId);

    assert.ok((await command(h.socket, { type: "start" }, h.latest().state.stageId)).ok);
    await h.next((v) => v.state.stage === "faceoff");
    assert.ok((await command(h.socket, { type: "openBuzzers" }, h.latest().state.stageId)).ok);
    const open = await ta.next((v) => v.canBuzz);
    const windowId = open.round!.buzzer.windowId;
    await tb.next((v) => v.canBuzz);

    const [ra, rb] = await Promise.all([
      command(ta.socket, { type: "buzz", windowId }, undefined, "buzz-a-1"),
      command(tb.socket, { type: "buzz", windowId }, undefined, "buzz-b-1"),
    ]);
    assert.equal([ra, rb].filter((r) => r.ok).length, 1, "exactly one buzz wins");
    const winner = ra.ok ? "A" : "B";
    const hv = await h.next((v) => v.state.round!.faceoff.buzzed !== null);
    assert.equal(hv.state.round!.faceoff.buzzed, winner);

    // Retrying the losing command returns the same rejection; the winner is unchanged.
    const loser = ra.ok ? { s: tb.socket, id: "buzz-b-1" } : { s: ta.socket, id: "buzz-a-1" };
    const retry = await command(loser.s, { type: "buzz", windowId }, undefined, loser.id);
    assert.equal(retry.ok, false);
    assert.equal(retry.duplicateAction, true);
    const stale = await command(loser.s, { type: "buzz", windowId: "w-old" });
    assert.equal(stale.ok, false);
    assert.equal(h.latest().state.round!.faceoff.buzzed, winner);

    // A retried moderator action is applied once.
    const q = h.latest().state.pack.main[0];
    const stageId = h.latest().state.stageId;
    const judge = { type: "faceoffJudge", answerId: q.answers[2].id };
    const first = await command(h.socket, judge, stageId, "judge-0001");
    const again = await command(h.socket, judge, stageId, "judge-0001");
    assert.ok(first.ok && again.ok && again.duplicateAction, JSON.stringify({ first, again }));
    const after = await h.next((v) => v.state.revision >= first.revision!);
    assert.deepEqual(after.state.round!.revealed, [q.answers[2].id]);

    // Stale stage IDs are rejected.
    const staleCmd = await command(h.socket, { type: "openBuzzers" }, stageId - 1);
    assert.equal(staleCmd.code, "stale");

    host.close();
    a.close();
    b.close();
  });

  it("reconnecting clients receive the current phase and scores", async () => {
    const { host, roomId, code } = await setupRoom();
    const a = new Device();
    const b = new Device();
    await a.call(`/api/join/${code}/claim`, "POST", { team: "A" });
    await b.call(`/api/join/${code}/claim`, "POST", { team: "B" });
    const h = await host.socket<HostView>("host", roomId);
    await command(h.socket, { type: "start" }, h.latest().state.stageId);
    await h.next((v) => v.state.stage === "faceoff");
    await command(h.socket, { type: "adjustScore", team: "B", delta: 42 }, h.latest().state.stageId);
    await h.next((v) => v.state.teams.B.score === 42);
    h.socket.disconnect();

    const h2 = await host.socket<HostView>("host", roomId);
    assert.equal(h2.latest().state.stage, "faceoff");
    assert.equal(h2.latest().state.teams.B.score, 42);
    const t2 = await b.socket<TeamView>("team", roomId);
    assert.equal(t2.latest().you, "B");
    assert.equal(t2.latest().teams.B.score, 42);
    host.close();
    a.close();
    b.close();
  });

  it("releasing a slot invalidates the old team session", async () => {
    const { host, roomId, code } = await setupRoom();
    const a = new Device();
    await a.call(`/api/join/${code}/claim`, "POST", { team: "A" });
    const ta = await a.socket<TeamView>("team", roomId);
    const h = await host.socket<HostView>("host", roomId);
    const revoked = new Promise<void>((r) => ta.socket.on("revoked", () => r()));
    const ack = (await h.socket.emitWithAck("release", { team: "A" })) as Ack;
    assert.ok(ack.ok);
    await revoked;
    await assert.rejects(a.socket("team", roomId), /not-team/);
    const newPhone = new Device();
    assert.equal((await newPhone.call(`/api/join/${code}/claim`, "POST", { team: "A" })).status, 200);
    host.close();
    a.close();
  });

  it("recovery code moves moderator authority to another phone", async () => {
    const { roomId, code, recoveryCode } = await setupRoom();
    const spare = new Device();
    assert.equal((await spare.call("/api/host/recover", "POST", { code, recoveryCode: "WRONG123" })).status, 403);
    assert.equal((await spare.call("/api/host/recover", "POST", { code, recoveryCode })).status, 200);
    const h = await spare.socket<HostView>("host", roomId);
    assert.equal(h.latest().state.code, code);
    spare.close();
  });
});

describe("packs API", () => {
  it("saves private drafts and refuses to start games from invalid packs", async () => {
    const mod = new Device();
    const created = await mod.call<{ pack: { id: string } }>("/api/host/packs", "POST", { kind: "blank" });
    assert.equal(created.status, 200);
    const other = new Device();
    assert.equal((await other.call(`/api/host/packs/${created.data.pack.id}`)).status, 404, "drafts are private");
    const room = await mod.call("/api/host/rooms", "POST", { packId: created.data.pack.id, teamNames: ["X", "Y"] });
    assert.equal(room.status, 400);
    const copy = await mod.call<{ pack: { id: string; name: string } }>("/api/host/packs", "POST", { kind: "copy", id: "starter" });
    assert.match(copy.data.pack.name, /copy/);
    const ok = await mod.call("/api/host/rooms", "POST", { packId: copy.data.pack.id, teamNames: ["X", "Y"] });
    assert.equal(ok.status, 200);
  });
});

describe("game rules API", () => {
  it("creates rooms with custom rules and refuses rules the pack cannot fill", async () => {
    const mod = new Device();
    const party = { multipliers: [1, 1, 2, 2, 3], target: 300, canPlayOnAfterTarget: true };
    const ok = await mod.call<{ roomId: string }>("/api/host/rooms", "POST", { packId: "starter", rules: { ...DEFAULT_RULES, ...party } });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    const tooLong = await mod.call<{ error: string }>("/api/host/rooms", "POST", { packId: "starter", rules: { ...DEFAULT_RULES, multipliers: [1, 1, 1, 1, 1, 1, 1, 1] } });
    assert.equal(tooLong.status, 400);
    assert.match(tooLong.data.error, /need 8 main questions/);
    const invalid = await mod.call("/api/host/rooms", "POST", { packId: "starter", rules: { ...DEFAULT_RULES, target: -5 } });
    assert.equal(invalid.status, 400);
  });
});
