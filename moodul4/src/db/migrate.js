// Migrations: runs src/migrations/*.sql in order, each one only once.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, transaction } from './index.js';
import { ROOT } from '../config.js';

export function migrate({ quiet = false } = {}) {
  const db = getDb();
  db.exec('CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime(\'now\')))');
  const done = new Set(db.prepare('SELECT name FROM _migrations').all().map((r) => r.name));
  const dir = path.join(ROOT, 'src', 'migrations');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  let count = 0;
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    // foreign keys off while a migration may rebuild tables (SQLite cannot toggle them inside a transaction)
    db.exec('PRAGMA foreign_keys = OFF');
    try {
      transaction((d) => {
        d.exec(sql);
        d.prepare('INSERT INTO _migrations (name) VALUES (?)').run(file);
        const broken = d.prepare('PRAGMA foreign_key_check').all();
        if (broken.length) throw new Error(`${file}: foreign key check failed (${broken.length} rows)`);
      });
    } finally {
      db.exec('PRAGMA foreign_keys = ON');
    }
    if (!quiet) console.log(`✓ migration ${file}`);
    count++;
  }
  if (!quiet) console.log(count ? `Done: ${count} migration(s).` : 'Database is up to date.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) migrate();
