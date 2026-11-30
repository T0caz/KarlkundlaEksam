// Ekspeditsioonide andmekiht (CRUD + otsing, filtrid, leheküljed).
// NB! Kõik väärtused lähevad päringusse parameetritena. SQL-i osad (WHERE/ORDER BY)
// valitakse ainult valgest nimekirjast — kasutaja tekst ei satu kunagi otse SQL-i.
import { getDb, transaction } from '../db/index.js';

const DEPTH = { madal: 'depth_m < 200', keskmine: 'depth_m BETWEEN 200 AND 1000', sugav: 'depth_m > 1000' };
const DURATION = { 1: 'duration_days <= 1', '2-3': 'duration_days BETWEEN 2 AND 3', 4: 'duration_days >= 4' };
const SORT = { date: 'start_date ASC, id ASC', 'price-asc': 'price_eur ASC, id ASC', 'price-desc': 'price_eur DESC, id ASC', 'depth-desc': 'depth_m DESC, id ASC' };
const escapeLike = (s) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

// andmebaasi rida -> sama kuju, mida kasutavad front-endi mallid (templates.js)
export function toView(row, images = []) {
  return {
    dbId: row.id,
    id: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
    region: row.region,
    place: row.place,
    coords: row.coords,
    depth: row.depth_m,
    days: row.duration_days,
    price: row.price_eur,
    date: row.start_date,
    added: row.created_at,
    seats: row.seats,
    seatsLeft: row.seats_left,
    rating: row.rating,
    reviews: row.reviews,
    temperature: row.temperature,
    visibility: row.visibility,
    wreck: { type: row.wreck_type, sank: row.wreck_sank, length: row.wreck_length, found: row.wreck_found },
    program: safeJson(row.program_json),
    included: safeJson(row.included_json),
    popular: !!row.is_popular,
    published: !!row.is_published,
    images: images.length ? images.map((i) => i.base_name) : ['hero-abyss'],
    imageRows: images,
  };
}
function safeJson(s) { try { const v = JSON.parse(s); return Array.isArray(v) ? v : []; } catch { return []; } }

function imagesFor(ids) {
  if (!ids.length) return new Map();
  const rows = getDb().prepare(`SELECT * FROM expedition_images WHERE expedition_id IN (${ids.map(() => '?').join(', ')}) ORDER BY position, id`).all(...ids);
  const map = new Map();
  for (const r of rows) { if (!map.has(r.expedition_id)) map.set(r.expedition_id, []); map.get(r.expedition_id).push(r); }
  return map;
}
const withImages = (rows) => { const imgs = imagesFor(rows.map((r) => r.id)); return rows.map((r) => toView(r, imgs.get(r.id) || [])); };

export function search({ q = '', region = '', depth = '', duration = '', sort = 'date', page = 1, pageSize = 6, includeHidden = false } = {}) {
  const where = [];
  const params = {};
  if (!includeHidden) where.push('is_published = 1');
  if (q) { where.push("(name LIKE :q ESCAPE '\\' OR place LIKE :q ESCAPE '\\' OR tagline LIKE :q ESCAPE '\\')"); params.q = `%${escapeLike(q)}%`; }
  if (region) { where.push('region = :region'); params.region = region; }
  if (DEPTH[depth]) where.push(DEPTH[depth]);
  if (DURATION[duration]) where.push(DURATION[duration]);
  const sql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const db = getDb();
  const total = db.prepare(`SELECT COUNT(*) AS c FROM expeditions ${sql}`).get(params).c;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, Number(page) || 1), pages);
  const rows = db.prepare(`SELECT * FROM expeditions ${sql} ORDER BY ${SORT[sort] || SORT.date} LIMIT :limit OFFSET :offset`)
    .all({ ...params, limit: pageSize, offset: (current - 1) * pageSize });
  return { items: withImages(rows), total, page: current, pages, pageSize };
}

export const latest = (n = 3) => withImages(getDb().prepare('SELECT * FROM expeditions WHERE is_published = 1 ORDER BY created_at DESC, id DESC LIMIT ?').all(n));
export const popular = () => withImages(getDb().prepare('SELECT * FROM expeditions WHERE is_published = 1 AND is_popular = 1 ORDER BY start_date').all());
export const upcoming = () => withImages(getDb().prepare('SELECT * FROM expeditions WHERE is_published = 1 ORDER BY start_date').all());
export const all = () => withImages(getDb().prepare('SELECT * FROM expeditions ORDER BY start_date').all());
export const events = () => getDb().prepare('SELECT * FROM events ORDER BY date').all()
  .map((e) => ({ date: e.date, title: e.title, place: e.place, status: e.status, statusLabel: e.status_label, href: e.href }));

export function bySlug(slug, { includeHidden = false } = {}) {
  const row = getDb().prepare(`SELECT * FROM expeditions WHERE slug = ? ${includeHidden ? '' : 'AND is_published = 1'}`).get(slug);
  return row ? withImages([row])[0] : null;
}
export function byId(id) {
  const row = getDb().prepare('SELECT * FROM expeditions WHERE id = ?').get(id);
  return row ? withImages([row])[0] : null;
}
export function related(exp, n = 3) {
  return withImages(getDb().prepare('SELECT * FROM expeditions WHERE is_published = 1 AND id != ? ORDER BY ABS(depth_m - ?) LIMIT ?').all(exp.dbId, exp.depth, n));
}
export const slugTaken = (slug, exceptId = 0) => !!getDb().prepare('SELECT 1 FROM expeditions WHERE slug = ? AND id != ?').get(slug, exceptId);

// "07:30 | Kogunemine" ridadest -> [["07:30","Kogunemine"]]
export const parseProgram = (txt) => txt.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 20).map((l) => {
  const [t, ...rest] = l.split('|');
  return rest.length ? [t.trim().slice(0, 30), rest.join('|').trim().slice(0, 200)] : ['', t.trim().slice(0, 200)];
});
export const parseLines = (txt) => txt.split('\n').map((l) => l.trim().slice(0, 200)).filter(Boolean).slice(0, 20);

function params(d, slug) {
  return {
    slug, name: d.name, tagline: d.tagline, description: d.description, region: d.region, place: d.place, coords: d.coords,
    depth: d.depth, days: d.days, price: d.price, date: d.date, seats: d.seats, seatsLeft: d.seatsLeft,
    temperature: d.temperature, visibility: d.visibility, wtype: d.wreckType, wsank: d.wreckSank, wlength: d.wreckLength, wfound: d.wreckFound,
    program: JSON.stringify(parseProgram(d.program)), included: JSON.stringify(parseLines(d.included)),
    popular: d.popular ? 1 : 0, published: d.published ? 1 : 0,
  };
}
const COLS = `slug = :slug, name = :name, tagline = :tagline, description = :description, region = :region, place = :place, coords = :coords,
  depth_m = :depth, duration_days = :days, price_eur = :price, start_date = :date, seats = :seats, seats_left = :seatsLeft,
  temperature = :temperature, visibility = :visibility, wreck_type = :wtype, wreck_sank = :wsank, wreck_length = :wlength, wreck_found = :wfound,
  program_json = :program, included_json = :included, is_popular = :popular, is_published = :published`;

export function create(d, slug, newImages = []) {
  return transaction((db) => {
    const { lastInsertRowid } = db.prepare(`INSERT INTO expeditions (slug, name, tagline, description, region, place, coords, depth_m, duration_days, price_eur,
      start_date, seats, seats_left, temperature, visibility, wreck_type, wreck_sank, wreck_length, wreck_found, program_json, included_json, is_popular, is_published)
      VALUES (:slug, :name, :tagline, :description, :region, :place, :coords, :depth, :days, :price, :date, :seats, :seatsLeft, :temperature, :visibility,
      :wtype, :wsank, :wlength, :wfound, :program, :included, :popular, :published)`).run(params(d, slug));
    addImages(db, Number(lastInsertRowid), newImages, d.name);
    return Number(lastInsertRowid);
  });
}
export function update(id, d, slug, newImages = [], removeIds = []) {
  return transaction((db) => {
    db.prepare(`UPDATE expeditions SET ${COLS}, updated_at = datetime('now') WHERE id = :id`).run({ ...params(d, slug), id });
    const removed = [];
    for (const imgId of removeIds) {
      const row = db.prepare('SELECT * FROM expedition_images WHERE id = ? AND expedition_id = ?').get(imgId, id);
      if (row) { db.prepare('DELETE FROM expedition_images WHERE id = ?').run(imgId); removed.push(row); }
    }
    addImages(db, id, newImages, d.name);
    return removed;
  });
}
function addImages(db, id, names, alt) {
  const start = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS p FROM expedition_images WHERE expedition_id = ?').get(id).p;
  const ins = db.prepare("INSERT INTO expedition_images (expedition_id, base_name, source, alt, position) VALUES (?, ?, 'upload', ?, ?)");
  names.forEach((n, i) => ins.run(id, n, alt, start + i));
}
export function remove(id) {
  return transaction((db) => {
    const imgs = db.prepare("SELECT * FROM expedition_images WHERE expedition_id = ? AND source = 'upload'").all(id);
    const { changes } = db.prepare('DELETE FROM expeditions WHERE id = ?').run(id);
    return changes ? imgs : null;
  });
}

// Koha broneerimine: vähendame vabu kohti ainult siis, kui neid jätkub (kaitse topeltbroneeringu vastu)
export function reserveSeats(db, expId, people) {
  return db.prepare('UPDATE expeditions SET seats_left = seats_left - ? WHERE id = ? AND seats_left >= ?').run(people, expId, people).changes === 1;
}
