import { applyCommand, createGame } from "../src/shared/engine.ts";
import type { Ack, Actor, Command } from "../src/shared/protocol.ts";
import type { GameState, Pack, TeamId } from "../src/shared/types.ts";
import type { GameRules } from "../src/shared/rules.ts";
import type { Presence } from "../src/shared/views.ts";
import { hash, safeEqual, shortCode, token } from "./auth.ts";
import { transaction, type DB } from "./db.ts";

interface LiveRoom {
  state: GameState;
  queue: Promise<unknown>;
  timer: ReturnType<typeof setTimeout> | null;
}

export interface RoomSummary {
  id: string;
  code: string;
  stage: string;
  teams: [string, string];
  scores: [number, number];
  packName: string;
  updatedAt: number;
}

/**
 * Owns live room state. Every mutation for a room runs through that room's
 * queue: dedupe by action ID, apply the pure engine, persist, then broadcast.
 */
export class RoomManager {
  private live = new Map<string, LiveRoom>();
  private presenceCounts = new Map<string, { A: number; B: number; display: number }>();
  onChange: (state: GameState) => void = () => {};
  onTeamRevoked: (roomId: string, team: TeamId) => void = () => {};

  private db: DB;
  constructor(db: DB) {
    this.db = db;
  }

  // ---------- lifecycle ----------

  /** Re-arms timers for rooms with a running Fast Money or answer clock when the server stopped. */
  resumeTimers() {
    const rows = this.db
      .prepare("SELECT id FROM rooms WHERE json_extract(state, '$.stage') = 'fmTurn' OR json_extract(state, '$.clock.deadline') IS NOT NULL")
      .all() as { id: string }[];
    for (const { id } of rows) {
      const room = this.load(id);
      if (room) this.schedule(id, room);
    }
  }

  create(opts: { ownerHash: string; pack: Pack; teamNames?: [string, string]; prize: string; rules?: GameRules }) {
    const roomId = token(12);
    const recoveryCode = shortCode(8);
    let code = shortCode();
    for (let i = 0; i < 20 && this.db.prepare("SELECT 1 FROM rooms WHERE code = ?").get(code); i++) code = shortCode();
    const now = Date.now();
    const state = createGame({ roomId, code, pack: opts.pack, teamNames: opts.teamNames, prize: opts.prize, rules: opts.rules, now });
    transaction(this.db, () => {
      this.db
        .prepare("INSERT INTO rooms (id, code, owner_hash, recovery_hash, state, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .run(roomId, code, opts.ownerHash, hash(recoveryCode), JSON.stringify(state), state.revision, now, now);
      this.db.prepare("INSERT INTO room_hosts (room_id, mod_hash) VALUES (?, ?)").run(roomId, opts.ownerHash);
    });
    this.live.set(roomId, { state, queue: Promise.resolve(), timer: null });
    return { roomId, code, recoveryCode };
  }

  private load(roomId: string): LiveRoom | null {
    const cached = this.live.get(roomId);
    if (cached) return cached;
    const row = this.db.prepare("SELECT state FROM rooms WHERE id = ?").get(roomId) as { state: string } | undefined;
    if (!row) return null;
    const room: LiveRoom = { state: JSON.parse(row.state) as GameState, queue: Promise.resolve(), timer: null };
    this.live.set(roomId, room);
    return room;
  }

  get(roomId: string): GameState | null {
    return this.load(roomId)?.state ?? null;
  }

  idForCode(code: string): string | null {
    const row = this.db.prepare("SELECT id FROM rooms WHERE code = ?").get(code.trim().toUpperCase()) as { id: string } | undefined;
    return row?.id ?? null;
  }

  // ---------- moderator access ----------

  isHost(roomId: string, modHash: string): boolean {
    return !!this.db.prepare("SELECT 1 FROM room_hosts WHERE room_id = ? AND mod_hash = ?").get(roomId, modHash);
  }

  /** Binds another moderator device to a room using the recovery code. */
  recover(code: string, recoveryCode: string, modHash: string): string | null {
    const row = this.db.prepare("SELECT id, recovery_hash FROM rooms WHERE code = ?").get(code.trim().toUpperCase()) as
      | { id: string; recovery_hash: string }
      | undefined;
    if (!row || !safeEqual(row.recovery_hash, hash(recoveryCode.trim().toUpperCase()))) return null;
    this.db.prepare("INSERT OR IGNORE INTO room_hosts (room_id, mod_hash) VALUES (?, ?)").run(row.id, modHash);
    return row.id;
  }

  roomsFor(modHash: string): RoomSummary[] {
    const rows = this.db
      .prepare(
        "SELECT r.id, r.state, r.updated_at FROM rooms r JOIN room_hosts h ON h.room_id = r.id WHERE h.mod_hash = ? ORDER BY r.updated_at DESC LIMIT 20",
      )
      .all(modHash) as { id: string; state: string; updated_at: number }[];
    return rows.map((r) => {
      const s = this.live.get(r.id)?.state ?? (JSON.parse(r.state) as GameState);
      return {
        id: r.id,
        code: s.code,
        stage: s.stage,
        teams: [s.teams.A.name, s.teams.B.name],
        scores: [s.teams.A.score, s.teams.B.score],
        packName: s.pack.name,
        updatedAt: r.updated_at,
      };
    });
  }

  // ---------- team sessions ----------

  teamForToken(roomId: string, raw: string | null): TeamId | null {
    if (!raw) return null;
    const h = hash(raw);
    const row = this.db.prepare("SELECT team FROM team_sessions WHERE room_id = ? AND token_hash = ?").get(roomId, h) as
      | { team: TeamId }
      | undefined;
    return row?.team ?? null;
  }

  /**
   * Claims a slot. With a `name` and no `team`, the phone takes the first free
   * slot and names it. Without a `name`, it rejoins the given named team.
   * Each attempt is serialized with game commands, so two phones racing for
   * one slot get one winner and the loser falls through to the other slot.
   */
  async claimTeam(
    roomId: string,
    want: { team?: TeamId; name?: string },
  ): Promise<{ ok: true; token: string; team: TeamId } | { ok: false; error: string; code?: string }> {
    const state = this.get(roomId);
    if (!state) return { ok: false, error: "Room not found." };
    const candidates: TeamId[] = want.team ? [want.team] : (["A", "B"] as const).filter((t) => !state.teams[t].claimed);
    if (candidates.length === 0) return { ok: false, error: "This game already has two teams.", code: "full" };

    let last: Ack | null = null;
    for (const team of candidates) {
      const raw = token();
      const ack = await this.dispatch(roomId, { role: "system" }, { type: "claimTeam", team, name: want.name }, {
        inTransaction: () => {
          this.db
            .prepare("INSERT OR REPLACE INTO team_sessions (room_id, team, token_hash, created_at) VALUES (?, ?, ?, ?)")
            .run(roomId, team, hash(raw), Date.now());
        },
      });
      if (ack.ok) return { ok: true, token: raw, team };
      last = ack;
      if (ack.code !== "taken" && ack.code !== "rejoin") break;
    }
    if (last?.code === "taken") return { ok: false, error: "Both team slots were just taken. This game is full.", code: "full" };
    return { ok: false, error: last?.error ?? "Could not join.", code: last?.code };
  }

  /** Frees a slot (lost phone). The previous team session stops working immediately. */
  async releaseTeam(roomId: string, team: TeamId): Promise<Ack> {
    const ack = await this.dispatch(roomId, { role: "system" }, { type: "releaseTeam", team }, {
      inTransaction: () => {
        this.db.prepare("DELETE FROM team_sessions WHERE room_id = ? AND team = ?").run(roomId, team);
      },
    });
    if (ack.ok) this.onTeamRevoked(roomId, team);
    return ack;
  }

  // ---------- presence ----------

  presence(roomId: string): Presence {
    const p = this.presenceCounts.get(roomId) ?? { A: 0, B: 0, display: 0 };
    return { A: p.A > 0, B: p.B > 0, display: p.display > 0 };
  }

  /** Returns true when the visible presence changed. */
  adjustPresence(roomId: string, who: TeamId | "display", delta: 1 | -1): boolean {
    const before = this.presence(roomId);
    const p = this.presenceCounts.get(roomId) ?? { A: 0, B: 0, display: 0 };
    p[who] = Math.max(0, p[who] + delta);
    this.presenceCounts.set(roomId, p);
    const after = this.presence(roomId);
    return before[who] !== after[who];
  }

  // ---------- commands ----------

  dispatch(
    roomId: string,
    actor: Actor,
    cmd: Command,
    opts: { actionId?: string; stageId?: number; inTransaction?: () => void } = {},
  ): Promise<Ack> {
    const room = this.load(roomId);
    if (!room) return Promise.resolve({ ok: false, error: "Room not found.", code: "missing" });

    const run = (): Ack => {
      const { actionId } = opts;
      if (actionId) {
        const prior = this.db.prepare("SELECT result FROM actions WHERE room_id = ? AND action_id = ?").get(roomId, actionId) as
          | { result: string }
          | undefined;
        if (prior) return { ...(JSON.parse(prior.result) as Ack), duplicateAction: true };
      }
      const now = Date.now();
      const result = applyCommand(room.state, actor, cmd, now, opts.stageId);
      const ack: Ack = result.ok ? { ok: true, revision: result.state.revision } : { ok: false, error: result.error, code: result.code };

      transaction(this.db, () => {
        if (result.ok) {
          this.db
            .prepare("UPDATE rooms SET state = ?, revision = ?, updated_at = ? WHERE id = ?")
            .run(JSON.stringify(result.state), result.state.revision, now, roomId);
          opts.inTransaction?.();
        }
        if (actionId) {
          this.db
            .prepare("INSERT INTO actions (room_id, action_id, result, created_at) VALUES (?, ?, ?, ?)")
            .run(roomId, actionId, JSON.stringify(ack), now);
        }
      });

      if (result.ok) {
        room.state = result.state;
        this.schedule(roomId, room);
        this.onChange(room.state);
      }
      return ack;
    };

    const next = room.queue.then(run, run);
    room.queue = next.catch(() => undefined);
    return next.catch((e: unknown) => {
      console.error("command failed", e);
      return { ok: false, error: "Server error.", code: "server" } satisfies Ack;
    });
  }

  private schedule(roomId: string, room: LiveRoom) {
    if (room.timer) clearTimeout(room.timer);
    room.timer = null;
    const s = room.state;
    if (s.clock?.deadline != null) {
      const wait = Math.max(0, s.clock.deadline - Date.now()) + 25;
      room.timer = setTimeout(() => {
        room.timer = null;
        void this.dispatch(roomId, { role: "system" }, { type: "clockTimeout" }).then((ack) => {
          if (!ack.ok && ack.code === "clock") this.schedule(roomId, room);
        });
      }, wait);
      return;
    }
    if (s.stage !== "fmTurn" || !s.fastMoney) return;
    const turn = s.fastMoney.turns[s.fastMoney.turn];
    if (turn.status !== "running" || turn.deadline === null) return;
    const wait = Math.max(0, turn.deadline - Date.now()) + 25;
    room.timer = setTimeout(() => {
      room.timer = null;
      void this.dispatch(roomId, { role: "system" }, { type: "fmTimeout" }).then((ack) => {
        // If it fired a hair early, try again shortly.
        if (!ack.ok && ack.code === "clock") this.schedule(roomId, room);
      });
    }, wait);
  }

  pruneActions(olderThanMs = 24 * 3600 * 1000) {
    this.db.prepare("DELETE FROM actions WHERE created_at < ?").run(Date.now() - olderThanMs);
  }
}
