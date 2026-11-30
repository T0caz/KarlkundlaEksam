// Andmebaasi ühendus: SQLite Node.js-i sisseehitatud mooduliga (node:sqlite).
// Kõik päringud käivad ettevalmistatud lausetega (prepare + parameetrid) — kaitse SQL-süsti vastu.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';

let db;
export function getDb() {
  if (db) return db;
  if (config.dbFile !== ':memory:') fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
  db = new DatabaseSync(config.dbFile);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000;');
  return db;
}

// Tehing: kõik või mitte midagi
export function transaction(fn) {
  const d = getDb();
  d.exec('BEGIN');
  try {
    const result = fn(d);
    d.exec('COMMIT');
    return result;
  } catch (e) {
    d.exec('ROLLBACK');
    throw e;
  }
}
