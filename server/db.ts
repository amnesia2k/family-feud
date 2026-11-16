import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

// SQLite on a persistent volume. DATA_DIR points at the mounted volume in
// production; locally it defaults to ./data.

const MIGRATIONS: string[] = [
  `CREATE TABLE rooms (
     id TEXT PRIMARY KEY,
     code TEXT NOT NULL UNIQUE,
     owner_hash TEXT NOT NULL,
     recovery_hash TEXT NOT NULL,
     state TEXT NOT NULL,
     revision INTEGER NOT NULL,
     created_at INTEGER NOT NULL,
     updated_at INTEGER NOT NULL
   );
   CREATE TABLE room_hosts (
     room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
     mod_hash TEXT NOT NULL,
     PRIMARY KEY (room_id, mod_hash)
   );
   CREATE TABLE team_sessions (
     room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
     team TEXT NOT NULL,
     token_hash TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     PRIMARY KEY (room_id, team)
   );
   CREATE TABLE actions (
     room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
     action_id TEXT NOT NULL,
     result TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     PRIMARY KEY (room_id, action_id)
   );
   CREATE TABLE packs (
     id TEXT PRIMARY KEY,
     owner_hash TEXT NOT NULL,
     name TEXT NOT NULL,
     data TEXT NOT NULL,
     updated_at INTEGER NOT NULL
   );
   CREATE INDEX packs_owner ON packs(owner_hash);
   CREATE INDEX rooms_owner ON rooms(owner_hash);`,
];

export type DB = DatabaseSync;

export function openDb(file?: string): DB {
  const target = file ?? path.join(process.env.DATA_DIR ?? path.join(process.cwd(), "data"), "game.sqlite");
  if (target !== ":memory:") mkdirSync(path.dirname(target), { recursive: true });
  const db = new DatabaseSync(target);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;");
  db.exec("CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)");
  const row = db.prepare("SELECT version FROM schema_version").get() as { version: number } | undefined;
  let version = row?.version ?? 0;
  if (!row) db.prepare("INSERT INTO schema_version (version) VALUES (0)").run();
  while (version < MIGRATIONS.length) {
    db.exec("BEGIN");
    try {
      db.exec(MIGRATIONS[version]);
      version += 1;
      db.prepare("UPDATE schema_version SET version = ?").run(version);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return db;
}

export function transaction<T>(db: DB, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
