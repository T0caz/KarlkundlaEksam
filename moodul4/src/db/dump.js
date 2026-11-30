// Andmebaasi dump: kirjutab kogu struktuuri ja andmed faili database/dump.sql
// (sama tulemus mis `sqlite3 database/nautilus.sqlite .dump`). Kasutajate paroolid on räsitud.
import fs from 'node:fs';
import path from 'node:path';
import { getDb } from './index.js';
import { ROOT } from '../config.js';

const db = getDb();
const q = (v) => (v === null ? 'NULL' : typeof v === 'number' || typeof v === 'bigint' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const out = ['-- Nautilus andmebaasi dump', `-- Loodud: ${new Date().toISOString()}`, 'PRAGMA foreign_keys = OFF;', 'BEGIN TRANSACTION;'];
const tables = db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid").all();
for (const t of tables) {
  out.push('', `${t.sql};`);
  if (t.name === 'sessions') continue; // sessioone ei ekspordi
  for (const row of db.prepare(`SELECT * FROM "${t.name}"`).all()) {
    out.push(`INSERT INTO "${t.name}" (${Object.keys(row).map((k) => `"${k}"`).join(', ')}) VALUES (${Object.values(row).map(q).join(', ')});`);
  }
}
for (const i of db.prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL").all()) out.push(`${i.sql};`);
out.push('COMMIT;', '');
const file = path.join(ROOT, 'database', 'dump.sql');
fs.writeFileSync(file, out.join('\n'));
console.log(`✓ ${path.relative(ROOT, file)}`);
