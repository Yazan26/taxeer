import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = process.env.DATA_DIR || path.resolve('data');
fs.mkdirSync(path.join(DATA_DIR, 'media'), { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'taxeer.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS cars (
    id TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    kind TEXT NOT NULL,            -- url | screenshot | plate
    input TEXT,                    -- original url / plate
    status TEXT NOT NULL,          -- queued | running | done | error
    steps TEXT NOT NULL DEFAULT '[]',
    listing TEXT,
    rdw TEXT,
    market TEXT,
    analysis TEXT,
    photos TEXT NOT NULL DEFAULT '[]',
    shots TEXT NOT NULL DEFAULT '[]',
    chat TEXT NOT NULL DEFAULT '[]',
    checks TEXT NOT NULL DEFAULT '{}',
    note TEXT NOT NULL DEFAULT '',
    stage TEXT NOT NULL DEFAULT 'nieuw', -- nieuw | interesse | bezichtiging | gekocht | afgevallen
    starred INTEGER NOT NULL DEFAULT 0,
    error TEXT
  );
`);

const JSON_COLS = ['steps', 'listing', 'rdw', 'market', 'analysis', 'photos', 'shots', 'chat', 'checks'];

function parse(row) {
  if (!row) return null;
  for (const c of JSON_COLS) row[c] = row[c] ? JSON.parse(row[c]) : null;
  row.starred = !!row.starred;
  return row;
}

export function createCar({ id, kind, input }) {
  const now = Date.now();
  db.prepare(`INSERT INTO cars (id, created_at, updated_at, kind, input, status) VALUES (?, ?, ?, ?, ?, 'queued')`)
    .run(id, now, now, kind, input || null);
  return getCar(id);
}

export function getCar(id) {
  return parse(db.prepare('SELECT * FROM cars WHERE id = ?').get(id));
}

export function listCars() {
  return db.prepare('SELECT * FROM cars ORDER BY created_at DESC').all().map(parse);
}

export function updateCar(id, patch) {
  const keys = Object.keys(patch);
  if (!keys.length) return getCar(id);
  const sets = keys.map(k => `${k} = ?`).join(', ');
  const vals = keys.map(k => {
    const v = patch[k];
    if (JSON_COLS.includes(k)) return v == null ? null : JSON.stringify(v);
    if (typeof v === 'boolean') return v ? 1 : 0;
    return v;
  });
  db.prepare(`UPDATE cars SET ${sets}, updated_at = ? WHERE id = ?`).run(...vals, Date.now(), id);
  return getCar(id);
}

export function deleteCar(id) {
  db.prepare('DELETE FROM cars WHERE id = ?').run(id);
  fs.rmSync(path.join(DATA_DIR, 'media', id), { recursive: true, force: true });
}

export function pendingCars() {
  return db.prepare(`SELECT id FROM cars WHERE status IN ('queued','running') ORDER BY created_at`).all().map(r => r.id);
}
