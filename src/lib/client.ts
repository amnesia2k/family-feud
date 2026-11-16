"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type { Ack } from "@/shared/protocol.ts";

export type Role = "host" | "team" | "display";
export type ConnStatus = "connecting" | "online" | "offline" | "denied" | "revoked";

/** Random ID that also works on plain-HTTP LAN pages (no crypto.randomUUID there). */
export function actionId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * JSON request with a timeout, so a request lost during a server restart or a
 * Wi-Fi drop fails visibly instead of leaving the page loading forever.
 * GETs are safe to repeat, so they retry once.
 */
export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const method = init?.method ?? "GET";
  const attempts = method === "GET" ? 2 : 1;
  let res: Response | null = null;
  for (let attempt = 1; attempt <= attempts && !res; attempt++) {
    try {
      res = await fetch(path, {
        method,
        headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
        credentials: "same-origin",
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      if (attempt === attempts) throw new Error("Couldn't reach the game server. Check the connection and try again.");
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  if (!res) throw new Error("Couldn't reach the game server.");
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}

interface Snapshot<V> {
  view: V;
  serverNow: number;
}

/**
 * Connects one role to one room. Applies snapshots in revision order, keeps a
 * server clock offset for countdowns, and retries commands with the same
 * action ID so the server can deduplicate them.
 */
export function useGameSocket<V>(role: Role, roomId: string | null, revisionOf: (v: V) => number) {
  const [view, setView] = useState<V | null>(null);
  const [status, setStatus] = useState<ConnStatus>("connecting");
  const [denial, setDenial] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const offsetRef = useRef(0);
  const revRef = useRef(-1);
  const revisionOfRef = useRef(revisionOf);

  useEffect(() => {
    revisionOfRef.current = revisionOf;
  });

  useEffect(() => {
    if (!roomId) return;
    const socket = io({ path: "/socket.io", auth: { role, roomId }, withCredentials: true, transports: ["websocket", "polling"] });
    socketRef.current = socket;

    const apply = (snap: Snapshot<V> | undefined) => {
      if (!snap?.view) return;
      const rev = revisionOfRef.current(snap.view);
      if (rev < revRef.current) return;
      revRef.current = rev;
      setView(snap.view);
    };

    const syncClock = () => {
      const t0 = Date.now();
      socket.timeout(4000).emit("time", (err: Error | null, serverNow: number) => {
        if (err) return;
        const t1 = Date.now();
        offsetRef.current = serverNow - (t0 + t1) / 2;
      });
    };

    socket.on("connect", () => {
      setStatus("online");
      setDenial(null);
      syncClock();
      socket.timeout(5000).emit("sync", (err: Error | null, snap: Snapshot<V>) => {
        if (!err) apply(snap);
      });
    });
    socket.on("snapshot", apply);
    socket.on("disconnect", () => setStatus((s) => (s === "revoked" ? s : "offline")));
    socket.on("revoked", () => setStatus("revoked"));
    socket.on("connect_error", (err) => {
      if (["not-host", "not-team", "room-not-found", "bad-role"].includes(err.message)) {
        setStatus("denied");
        setDenial(err.message);
        socket.disconnect();
      } else {
        setStatus("offline");
      }
    });
    const resync = setInterval(syncClock, 30_000);
    return () => {
      clearInterval(resync);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [role, roomId]);

  const send = useCallback(async (command: unknown, stageId?: number): Promise<Ack> => {
    const socket = socketRef.current;
    if (!socket) return { ok: false, error: "Not connected." };
    const envelope = { actionId: actionId(), stageId, command };
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        if (!socket.connected) await new Promise((r) => setTimeout(r, 600));
        const ack = (await socket.timeout(3500).emitWithAck("command", envelope)) as Ack;
        return ack;
      } catch {
        // timed out: retry with the same action ID
      }
    }
    return { ok: false, error: "No response from the server. Check the connection." };
  }, []);

  const release = useCallback(async (team: "A" | "B"): Promise<Ack> => {
    const socket = socketRef.current;
    if (!socket) return { ok: false, error: "Not connected." };
    try {
      return (await socket.timeout(5000).emitWithAck("release", { team })) as Ack;
    } catch {
      return { ok: false, error: "No response from the server." };
    }
  }, []);

  const serverNow = useCallback(() => Date.now() + offsetRef.current, []);

  return { view, status, denial, send, release, serverNow };
}

/**
 * Current server time as state, refreshed every `ms` while `active`.
 * Returned as a value (not a re-render trigger) so the React Compiler sees
 * countdown math depend on it instead of memoizing a stale result.
 */
export function useServerClock(active: boolean, serverNow: () => number, ms = 100): number {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(serverNow());
    const id = setInterval(tick, ms);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(id);
      clearTimeout(first);
    };
  }, [active, ms, serverNow]);
  return now;
}

export function secondsLeft(deadline: number | null, now: number): number {
  if (deadline === null) return 0;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
