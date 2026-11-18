import { blankPack, fillImportDefaults, isPlayable, newId, parsePack, validatePack } from "../src/shared/pack.ts";
import { STARTER_PACK, STARTER_PACK_ID } from "../src/shared/starter-pack.ts";
import type { Pack } from "../src/shared/types.ts";
import type { DB } from "./db.ts";

export interface PackSummary {
  id: string;
  name: string;
  builtIn: boolean;
  practice: boolean;
  playable: boolean;
  errors: number;
  /** Main questions, so the create screen can warn when the rules need more rounds. */
  mainQuestions: number;
  updatedAt: number;
}

/** Moderator-private pack drafts. Built-in packs are read-only and shared. */
export class PackStore {
  private db: DB;
  constructor(db: DB) {
    this.db = db;
  }

  list(owner: string): PackSummary[] {
    const rows = this.db
      .prepare("SELECT data, updated_at FROM packs WHERE owner_hash = ? ORDER BY updated_at DESC")
      .all(owner) as { data: string; updated_at: number }[];
    const mine = rows.map((r) => summarize(JSON.parse(r.data) as Pack, false, r.updated_at));
    return [summarize(STARTER_PACK, true, 0), ...mine];
  }

  get(owner: string, id: string): { pack: Pack; builtIn: boolean } | null {
    if (id === STARTER_PACK_ID) return { pack: structuredClone(STARTER_PACK), builtIn: true };
    const row = this.db.prepare("SELECT data FROM packs WHERE id = ? AND owner_hash = ?").get(id, owner) as { data: string } | undefined;
    return row ? { pack: JSON.parse(row.data) as Pack, builtIn: false } : null;
  }

  /** Saves a draft. Drafts may be incomplete; only playable packs can start a game. */
  save(owner: string, id: string, input: unknown): { pack: Pack } | { error: string } {
    if (id === STARTER_PACK_ID) return { error: "The built-in pack is read-only. Duplicate it to edit." };
    const parsed = parsePack(input);
    if ("error" in parsed) return parsed;
    const pack = { ...parsed.pack, id };
    const existing = this.db.prepare("SELECT owner_hash FROM packs WHERE id = ?").get(id) as { owner_hash: string } | undefined;
    if (existing && existing.owner_hash !== owner) return { error: "Pack not found." };
    this.db
      .prepare(
        "INSERT INTO packs (id, owner_hash, name, data, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, data = excluded.data, updated_at = excluded.updated_at",
      )
      .run(id, owner, pack.name, JSON.stringify(pack), Date.now());
    return { pack };
  }

  create(owner: string, from: { kind: "blank" } | { kind: "copy"; id: string } | { kind: "import"; json: unknown }) {
    let base: unknown;
    if (from.kind === "blank") base = blankPack();
    else if (from.kind === "copy") {
      const src = this.get(owner, from.id);
      if (!src) return { error: "Pack not found." };
      base = { ...src.pack, name: `${src.pack.name} (copy)` };
    } else {
      const json = fillImportDefaults(from.json);
      base = json && typeof json === "object" && !Array.isArray(json) ? { ...(json as object), id: "import" } : json;
    }
    return this.save(owner, newId("p"), base);
  }

  delete(owner: string, id: string) {
    this.db.prepare("DELETE FROM packs WHERE id = ? AND owner_hash = ?").run(id, owner);
  }
}

function summarize(pack: Pack, builtIn: boolean, updatedAt: number): PackSummary {
  const errors = validatePack(pack).filter((i) => i.level === "error").length;
  return { id: pack.id, name: pack.name, builtIn, practice: pack.practice, playable: isPlayable(pack), errors, mainQuestions: pack.main.length, updatedAt };
}
