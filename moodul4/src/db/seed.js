// Algandmed: administraator (.env põhjal) + moodul 3 ekspeditsioonid ja sündmused.
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { getDb, transaction } from './index.js';
import { migrate } from './migrate.js';
import { config } from '../config.js';
import { expeditions, events } from '../shared/data.js';

export async function seed({ quiet = false, adminEmail, adminPassword } = {}) {
  migrate({ quiet: true });
  const db = getDb();
  const email = (adminEmail || config.admin.email || '').toLowerCase();
  const password = adminPassword || config.admin.password;

  if (email && password) {
    if (password.length < 10) throw new Error('ADMIN_PASSWORD peab olema vähemalt 10 märki.');
    const hash = await bcrypt.hash(password, 12);
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, existing.id);
    else db.prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)').run(email, config.admin.name, hash, 'admin');
    if (!quiet) console.log(`✓ administraator ${email}`);
  } else if (!quiet) {
    console.warn('! ADMIN_EMAIL / ADMIN_PASSWORD puudub .env failis — administraatorit ei loodud.');
  }

  const count = db.prepare('SELECT COUNT(*) AS c FROM expeditions').get().c;
  if (count === 0) {
    transaction((d) => {
      const ins = d.prepare(`INSERT INTO expeditions (slug, name, tagline, description, region, place, coords, depth_m, duration_days, price_eur, start_date,
        seats, seats_left, rating, reviews, temperature, visibility, wreck_type, wreck_sank, wreck_length, wreck_found, program_json, included_json, is_popular, created_at)
        VALUES (:slug, :name, :tagline, :description, :region, :place, :coords, :depth, :days, :price, :date, :seats, :seatsLeft, :rating, :reviews,
        :temperature, :visibility, :wtype, :wsank, :wlength, :wfound, :program, :included, :popular, :added)`);
      const img = d.prepare('INSERT INTO expedition_images (expedition_id, base_name, source, alt, position) VALUES (?, ?, ?, ?, ?)');
      for (const e of expeditions) {
        const { lastInsertRowid } = ins.run({
          slug: e.id, name: e.name, tagline: e.tagline, description: e.description.join('\n\n'), region: e.region, place: e.place, coords: e.coords,
          depth: e.depth, days: e.days, price: e.price, date: e.date, seats: e.seats, seatsLeft: e.seatsLeft, rating: e.rating, reviews: e.reviews,
          temperature: e.temperature, visibility: e.visibility, wtype: e.wreck.type, wsank: e.wreck.sank, wlength: e.wreck.length, wfound: e.wreck.found,
          program: JSON.stringify(e.program), included: JSON.stringify(e.included), popular: e.popular ? 1 : 0, added: `${e.added} 12:00:00`,
        });
        e.images.forEach((name, i) => img.run(lastInsertRowid, name, 'static', '', i));
      }
      const ev = d.prepare('INSERT INTO events (date, title, place, status, status_label, href) VALUES (?, ?, ?, ?, ?, ?)');
      for (const x of events) ev.run(x.date, x.title, x.place, x.status, x.statusLabel, x.href ? x.href.replace(/^ekspeditsioon\.html\?id=/, '/ekspeditsioonid/') : null);
    });
    if (!quiet) console.log(`✓ ${expeditions.length} ekspeditsiooni ja ${events.length} sündmust`);
  } else if (!quiet) console.log('Ekspeditsioonid on juba olemas — jätan vahele.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) seed().catch((e) => { console.error(e.message); process.exit(1); });
